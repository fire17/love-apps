#!/usr/bin/env python3
"""Local tests only. This starts a private host and terminates only its own children."""

import argparse
import hashlib
import http.client as http
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit

SOURCE = Path(__file__).resolve().parent
HOST = SOURCE / "server.py"
engine = SOURCE / "engine"
if not __debug__:
    raise SystemExit("Use Python without -O to keep the checks active.")


def native_test():
    with tempfile.TemporaryDirectory(prefix="love-native ") as tmp:
        p = Path(tmp)
        for f in [HOST, engine] + [
            SOURCE / (name + ".love") for name in ("stock", "next", "fault", "mock")
        ]:
            assert f.is_file() and not f.is_symlink()
            shutil.copy(f, p / f.name)
        summary = {
            "host": hashlib.sha256((p / "server.py").read_bytes()).hexdigest(),
            "engine": hashlib.sha256((p / "engine").read_bytes()).hexdigest(),
            "python": sys.version.split()[0],
            "steps": [],
        }
        proc = subprocess.Popen(
            [sys.executable, "-B", "server.py"],
            cwd=p,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            env={"PATH": "/usr/bin:/bin", "HOME": tmp, "TMPDIR": tmp},
        )
        workers = set()
        try:
            origin = proc.stdout.readline().strip().rstrip("/")
            url = urlsplit(origin)
            assert url.hostname == "127.0.0.1" and url.port > 0

            def request(action="inspect", key=None, **fields):
                c = http.HTTPConnection(url.hostname, url.port, timeout=28)
                h = {"Origin": origin, "Content-Type": "application/json"}
                if key:
                    h["X-Love-Request"] = key
                try:
                    c.request(
                        "POST",
                        "/command",
                        headers=h,
                        body=json.dumps(dict(action=action, **fields)),
                    )
                    r = c.getresponse()
                    out = json.loads(r.read())
                    keys = [
                        "ok",
                        "accepted",
                        "generation",
                        "revision",
                        "healed",
                        "open",
                        "incident",
                        "owner",
                        "message",
                    ]
                    details = {
                        "action": action,
                        **{k: out[k] for k in keys if k in out},
                    }
                    details.update(
                        {
                            k: r.getheader("X-Love-" + k)
                            for k in [
                                "Records",
                                "Agent",
                                "Restarts",
                                "Replayed",
                                "Retry",
                                "Duplicate",
                            ]
                        }
                    )
                    summary["steps"].append(details)
                    print(
                        "native",
                        action,
                        details["message"],
                        "· records",
                        details["Records"],
                        "· restarts",
                        details["Restarts"],
                    )
                    assert r.status == 200, out
                    return out
                finally:
                    c.close()

            def worker():
                x = int(
                    subprocess.check_output(["/usr/bin/pgrep", "-P", str(proc.pid)])
                )
                cmd = subprocess.check_output(
                    ["/bin/ps", "-o", "command=", "-p", str(x)], text=True
                ).strip()
                assert cmd == str(p / "engine"), cmd
                workers.add(x)
                return x

            def text(name):
                return (p / (name + ".love")).read_text()

            r = request()
            assert r["generation"] == 0
            first = worker()
            listener = http.HTTPConnection(url.hostname, url.port, timeout=16)
            try:
                listener.request("GET", "/changes?after=0")
                request("simulate", source=text("mock"), name="add", value=2)
                request("check", source=text("stock"))
                r = request("swap", source=text("stock"))
                notice = listener.getresponse()
                assert notice.status == 200
                assert json.loads(notice.read()) == {"changed": True, "records": 1}
                summary["first_activation_notified"] = True
            finally:
                listener.close()
            assert r["ok"]
            r = request("send", name="add", value=1, generation=r["generation"])
            assert r["ok"]
            r = request("swap", source=text("fault"), generation=r["generation"])
            assert r["ok"]
            event = dict(name="add", value=2, generation=r["generation"])
            issue = request("send", key="once", **event)
            assert issue["healed"] and issue["accepted"] and issue["open"]
            r = request(
                "claim",
                owner="atlas",
                incident=issue["incident"],
                generation=issue["generation"],
            )
            assert r["ok"] and r["owner"] == "atlas"
            before = request()
            assert worker() == first
            os.kill(first, signal.SIGKILL)
            after = request()
            assert after == before and worker() != first
            assert (
                summary["steps"][-1]["Replayed"] == "5"
                and summary["steps"][-1]["Agent"] == "atlas"
            )
            assert request("send", key="once", **event) == issue
            assert summary["steps"][-1]["Duplicate"] == "1"
            assert request() == before
            r = request(
                "resolve",
                owner="atlas",
                incident=issue["incident"],
                generation=issue["generation"],
            )
            assert r["ok"] and not r["open"]
            r = request("swap", source=text("next"), generation=r["generation"])
            assert r["ok"]
            r = request("rollback", generation=r["generation"])
            assert r["ok"]
            before = request()
            os.kill(worker(), signal.SIGKILL)
            assert request() == before
            worker()
            assert summary["steps"][-1]["Replayed"] == "8"
            frozen = worker()
            os.kill(frozen, signal.SIGSTOP)
            for _ in range(80):
                state = subprocess.check_output(
                    ["/bin/ps", "-p", str(frozen), "-o", "state="], text=True
                ).strip()
                if "T" in state:
                    break
                time.sleep(0.02)
            assert "T" in state
            started = time.monotonic()
            assert request() == before
            elapsed = time.monotonic() - started
            assert 2.8 <= elapsed < 15 and worker() != frozen
            info = summary["steps"][-1]
            assert (info["Restarts"], info["Retry"], info["Replayed"]) == (
                "3",
                "1",
                "8",
            )
            summary["stalled_worker_recovery_seconds"] = round(elapsed, 3)
            summary["sigkill_count"] = 2
            print(
                "PASS native worker timeout, restored after",
                round(elapsed, 3),
                "seconds",
            )
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=20)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
                raise
            assert not proc.stderr.read() and proc.returncode == 0
            for i in workers:
                try:
                    os.kill(i, 0)
                except ProcessLookupError:
                    pass
                else:
                    raise AssertionError("worker still running")
        summary.update(
            exited=True, equivalentAfterRecovery=True, nativeWorkers=len(workers)
        )
        return summary


# This small substitute runs only in disposable fixture folders.
FIXTURE = r"""#!/usr/bin/python3 -B
from pathlib import Path
import json, os, sys, time


def note(message):
    with Path("stats").open("a") as f:
        print(message, file=f)


note("boot " + str(os.getpid()))
assert "HOST_TEST_PRIVATE" not in os.environ


def mode():
    return Path("mode").read_text() if Path("mode").exists() else ""


if mode() == "no_read":
    time.sleep(60)
n = gen = incident = 0
owner = ""
for line in sys.stdin.buffer:
    c = json.loads(line)
    assert list(c) == [
        "action",
        "source",
        "name",
        "value",
        "generation",
        "owner",
        "incident",
    ]
    a = c["action"]
    note("command " + a)
    accepted = ok = True
    if a in ("inspect", "simulate", "check"):
        accepted = False
    if a == "swap":
        gen += 1
    if a == "send":
        if c["name"] == "refused":
            accepted = ok = False
        elif c["name"] == "failed":
            incident += 1
            ok = False
        else:
            n += c["value"]
    if a == "claim":
        owner = c["owner"]
    if a == "rollback":
        gen += 1
    if a == "resolve":
        incident = 0
    m = mode()
    if m == "slow" and a == "send":
        time.sleep(0.12)
    result = {
        "ok": ok,
        "accepted": accepted,
        "generation": gen,
        "revision": n,
        "incident": incident,
        "owner": owner,
        "message": "OK",
    }
    if m == "die_once":
        Path("mode").unlink()
        os._exit(32)
    if m == "crash":
        os._exit(33)
    if m == "diverge":
        result["revision"] += 101
    if m == "silent":
        time.sleep(60)
    if m == "split":
        sys.stdout.buffer.write(b'{"ok":')
        sys.stdout.flush()
        os._exit(33)
    if m == "too_big":
        result["x"] = "a" * (4 * 1024 * 1024 + 10)
    if m == "large":
        result["x"] = "a" * (4 * 1024 * 1024 - 255)
    if m == "invalid":
        print('{"error":"private stack detail"}', flush=True)
        continue
    if m == "double":
        print('{"ok":true,"accepted":false}\n{"ok":true,"accepted":false}', flush=True)
        continue
    if m == "loud":
        sys.stderr.buffer.write(b"sensitive traceback" * 99999)
    if m == "bad_owner":
        result["owner"] = "x\r\nX-Bad: yes"
    print(json.dumps(result, separators=(",", ":")), flush=True)
"""
results = {
    "host": hashlib.sha256(HOST.read_bytes()).hexdigest(),
    "python": sys.version.split()[0],
    "checks": [],
}


def passed(s):
    print("PASS", s, flush=True)
    results["checks"].append(s)


def encoded(obj):
    return json.dumps(obj).encode()


class Trial:
    def __init__(self, d):
        self.d = Path(d)
        shutil.copy(HOST, self.d / "server.py")
        (self.d / "engine").write_text(FIXTURE)
        (self.d / "engine").chmod(0o700)
        for name in ["index.html", "theme.css", "app.js", "stock.love", "secret.data"]:
            (self.d / name).write_text("fixture " + name)
        (self.d / "trap.js").symlink_to("secret.data")
        os.link(self.d / "secret.data", self.d / "alias.love")
        self.p = subprocess.Popen(
            [sys.executable, "-B", "server.py"],
            cwd=d,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            env={
                "PATH": "/usr/bin:/bin",
                "HOST_TEST_PRIVATE": "private",
                "HOME": d,
                "TMPDIR": d,
            },
        )
        self.origin = self.p.stdout.readline().strip().rstrip("/")
        self.u = urlsplit(self.origin)
        assert self.u.hostname == "127.0.0.1" and self.u.port > 0

    def mode(self, m):
        (self.d / "mode").write_text(m)

    def boots(self):
        f = self.d / "stats"
        return (
            [
                int(line.split()[1])
                for line in f.read_text().splitlines()
                if line.startswith("boot ")
            ]
            if f.exists()
            else []
        )

    def kill(self):
        pid = self.boots()[-1]
        assert subprocess.check_output(
            ["/bin/ps", "-o", "ppid=", "-p", str(pid)], text=True
        ).strip() == str(self.p.pid)
        os.kill(pid, signal.SIGKILL)

    def req(
        self,
        body=None,
        path="/command",
        code=200,
        method="POST",
        key=None,
        headers=None,
    ):
        c = http.HTTPConnection(self.u.hostname, self.u.port, timeout=25)
        h = {"Origin": self.origin, "Content-Type": "application/json"}
        if key:
            h["X-Love-Request"] = key
        for k, v in (headers or {}).items():
            if v is None:
                h.pop(k, None)
            else:
                h[k] = v
        try:
            if isinstance(body, dict):
                body = encoded(body)
            c.request(method, path, body=body, headers=h)
            r = c.getresponse()
            raw = r.read()
            assert r.status == code, (r.status, code, path, raw[:128])
            assert r.getheader("Access-Control-Allow-Origin") is None
            assert r.getheader("X-Content-Type-Options") == "nosniff"
            assert r.getheader("X-Bad") is None
            if method == "HEAD":
                return raw, dict(r.getheaders())
            if code != 200:
                data = json.loads(raw)
                assert data["accepted"] is False and "private" not in str(data)
            return (json.loads(raw) if method == "POST" or code != 200 else raw), dict(
                r.getheaders()
            )
        finally:
            c.close()

    def post(self, a, **kw):
        return self.req({"action": a, **kw})

    def done(self):
        self.p.terminate()
        try:
            self.p.wait(timeout=10)
        except subprocess.TimeoutExpired:
            self.p.kill()
            self.p.wait()
            raise
        err = self.p.stderr.read()
        assert not err, err[:220]
        assert self.p.returncode == 0, self.p.returncode
        for pid in self.boots():
            try:
                os.kill(pid, 0)
            except ProcessLookupError:
                pass
            else:
                raise AssertionError("test engine left running")


@contextmanager
def trial():
    with tempfile.TemporaryDirectory(prefix="love-fixture ") as d:
        t = Trial(d)
        try:
            yield t
        finally:
            t.done()


def fixtures():
    with trial() as t:

        def waiting(n):
            client = http.HTTPConnection(t.u.hostname, t.u.port, timeout=16)
            client.request("GET", "/changes?after=" + str(n))
            return client

        def notified(client, n):
            try:
                notice = client.getresponse()
                assert notice.status == 200
                assert notice.getheader("X-Love-Records") == str(n)
                assert json.loads(notice.read()) == {"changed": True, "records": n}
            finally:
                client.close()

        t.req(path="/changes?after=-1", method="GET", code=404)
        t.req(
            path="/changes?after=0", method="GET", code=403, headers={"Origin": "null"}
        )
        listeners = [waiting(0) for _ in range(4)]
        time.sleep(0.2)
        t.req(path="/changes?after=0", method="GET", code=429)
        assert not t.boots()
        listeners.pop().close()
        time.sleep(0.15)
        listeners.append(waiting(0))
        time.sleep(0.15)
        assert t.post("inspect")[1]["X-Love-Records"] == "0"
        assert t.post("send", name="refused")[1]["X-Love-Records"] == "0"
        assert (
            t.req({"action": "send", "value": 1}, key="fresh")[1]["X-Love-Records"]
            == "1"
        )
        for client in listeners:
            notified(client, 1)
        notified(waiting(0), 1)
        c = waiting(1)
        assert (
            t.req({"action": "send", "value": 1}, key="fresh")[1]["X-Love-Duplicate"]
            == "1"
        )
        assert t.post("send", name="failed")[1]["X-Love-Records"] == "2"
        notified(c, 2)
        passed(
            "Four simultaneous watches wake on commits, release disconnected slots and ignore duplicate receipts"
        )
        # Pending watches must never keep a stopped host alive.
        idle = waiting(2)
        time.sleep(0.1)
        began = time.monotonic()
    idle.close()
    assert time.monotonic() - began < 4
    passed("Host exits with a pending watch")
    with trial() as t:
        began = time.monotonic()
        body, h = t.req(method="GET", path="/changes?after=0", headers={"Origin": None})
        duration = time.monotonic() - began
        assert json.loads(body) == {"records": 0, "changed": False}
        assert 11.8 <= duration <= 17 and not t.boots()
        results["idle_watch_seconds"] = round(duration, 3)
        passed("Idle watch expires without starting the engine")
    with trial() as t:
        for p, m in [
            ("index.html", "text/html"),
            ("theme.css", "text/css"),
            ("app.js", "text/javascript"),
            ("stock.love", "text/plain"),
        ]:
            b, h = t.req(None, "/" + p, method="GET")
            assert b == ("fixture " + p).encode() and h["Content-Type"].startswith(m)
        assert t.req(None, "/", method="HEAD")[0] == b""
        for path in [
            "/../server.py",
            "/engine",
            "/server.py",
            "/anything.html",
            "/trap.js",
            "/alias.love",
            "/stock.love?secret",
            "/%2e%2e/secret.js",
            "/.data.js",
            "/command",
        ]:
            t.req(path=path, method="GET", code=404)
        passed("Static allowlist, MIME types, traversal and link rejection")
        for h in [
            {"Origin": None},
            {"Origin": "null"},
            {"Origin": "http://example.invalid"},
            {"Host": "localhost"},
            {"Sec-Fetch-Site": "cross-site"},
        ]:
            t.req({}, headers=h, code=403)
        for h in [
            {"Content-Type": None},
            {"Content-Type": "text/plain"},
            {"Content-Type": "application/jsonx"},
        ]:
            t.req({}, headers=h, code=415)
        for h in [
            {"Content-Encoding": "gzip"},
            {"Transfer-Encoding": "chunked"},
            {"Expect": "100-continue"},
            {"X-Love-Request": "a b"},
        ]:
            t.req({}, headers=h, code=400)
        for bad in [
            b"[]",
            b"null",
            b"{",
            b'{"action":"inspect","action":"swap"}',
            b'{"value":NaN}',
            b'{"name":"\\ud800"}',
            {"action": "shell"},
            {"unknown": "path"},
            {"value": True},
            {"generation": -1},
            {"incident": 2**64},
            {"value": -(2**63) - 1},
            {"name": "x" * 257},
        ]:
            t.req(bad, code=400)
        for path in ["/execute", "/command?command=bad"]:
            t.req({}, path=path, code=404)
        t.req(b" " * 262145, code=413)
        t.req({"source": "a" * 32769}, code=413)
        t.req({"source": "🙂" * 8193}, code=413)
        assert not t.boots()
        passed(
            "Origin, host, MIME, framing, JSON types, bounds and schema checked before launch"
        )
        info, h = t.req({})
        assert h["X-Love-Restarts"] == "0" and info["revision"] == 0
        t.post("simulate", source="🙂" * 8192)
        t.post("check", source="a" * 32768)
        assert t.post("swap", source="my app")[0]["generation"] == 1
        good = {"action": "send", "value": 7, "name": "add"}
        r, h = t.req(good, key="event-1")
        assert r["revision"] == 7 and h["X-Love-Records"] == "2"
        r, h = t.req(good, key="event-1")
        assert r["revision"] == 7 and h["X-Love-Duplicate"] == "1"
        t.req({**good, "value": 8}, key="event-1", code=409)
        r, h = t.post("send", name="refused")
        assert not r["accepted"] and h["X-Love-Records"] == "2"
        r, h = t.post("send", name="failed")
        assert not r["ok"] and r["accepted"] and h["X-Love-Records"] == "3"
        r, h = t.post("claim", owner="atlas", incident=1)
        assert h["X-Love-Agent"] == "atlas"
        t.kill()
        r, h = t.post("inspect")
        assert (r["revision"], r["incident"], r["owner"]) == (7, 1, "atlas")
        assert [
            h[k] for k in ["X-Love-Restarts", "X-Love-Replayed", "X-Love-Retry"]
        ] == ["1", "4", "1"], h
        assert t.req(good, key="event-1")[0]["revision"] == 7
        passed("SIGKILL, accepted failed event, claim and receipt deduplication")
        t.mode("die_once")
        r, h = t.post("send", value=11)
        assert (
            r["revision"] == 18
            and h["X-Love-Restarts"] == "2"
            and h["X-Love-Replayed"] == "4"
            and h["X-Love-Retry"] == "1"
        )
        assert t.post("resolve", owner="atlas")[0]["incident"] == 0
        assert t.post("rollback")[0]["generation"] == 2
        t.kill()
        r, h = t.post("inspect")
        assert (
            r["revision"] == 18
            and r["incident"] == 0
            and r["generation"] == 2
            and h["X-Love-Replayed"] == "7"
        )
        passed(
            "Lost reply after mutation, automatic one retry, full replay of all mutation types"
        )
        t.kill()
        t.mode("diverge")
        r, h = t.req(good, code=503)
        assert r["error"] == "replay_mismatch"
        t.mode("")
        assert t.post("inspect")[0]["revision"] == 18
        passed(
            "Divergent restored state blocks new work, original history still available"
        )
        t.mode("bad_owner")
        assert t.post("inspect")[1]["X-Love-Agent"] == "operator"
        t.mode("loud")
        assert t.post("inspect")[0]["revision"] == 18
        passed("Header injection refused and large stderr discarded")
    with trial() as t:
        t.mode("slow")
        with ThreadPoolExecutor(max_workers=8) as pool:
            rs = list(
                pool.map(lambda i: t.post("send", value=1)[0]["revision"], range(8))
            )
        assert sorted(rs) == list(range(1, 9))
        with ThreadPoolExecutor(max_workers=5) as pool:
            rs = list(
                pool.map(
                    lambda i: t.req({"action": "send", "value": 3}, key="one")[0][
                        "revision"
                    ],
                    range(5),
                )
            )
        assert rs == [11] * 5 and t.post("inspect")[0]["revision"] == 11
        passed(
            "Eight simultaneous writers serialized and five repeated request IDs applied once"
        )
    with trial() as t:
        for m in ["invalid", "split", "double", "crash", "too_big"]:
            n = len(t.boots())
            t.mode(m)
            t.req({}, code=503)
            assert len(t.boots()) == n + 2, (m, t.boots())
        t.mode("large")
        r, h = t.post("inspect")
        assert len(r["x"]) == 4 * 1024 * 1024 - 255
        passed(
            "Corrupt, partial, duplicate, empty and oversized replies retry once. Near 4 MiB succeeds"
        )
    with trial() as t:
        for i in range(2048):
            t.post("send", value=1)
        assert t.req({"action": "send"}, code=507)[0]["error"] == "history_full"
        assert t.post("inspect")[0]["revision"] == 2048
        t.kill()
        r, h = t.post("inspect")
        assert r["revision"] == 2048 and h["X-Love-Replayed"] == "2048"
        passed(
            "Full 2,048-command replay, writes refused at history limit, reads remain available"
        )
    with trial() as t:
        t.mode("no_read")
        start = time.monotonic()
        r, h = t.req({"action": "swap", "source": "\x01" * 32768}, code=504)
        assert 5.9 <= time.monotonic() - start < 10 and len(t.boots()) == 2
        t.mode("")
        assert t.post("inspect")[0]["generation"] == 0
        passed("Unresponsive worker bounded to two timed attempts and discarded")
    with trial() as t:
        t.mode("large")
        for n in range(5):
            r, _ = t.req({"action": "send", "value": 1}, key="ref-" + str(n))
            assert r["revision"] == n + 1
        assert (
            t.req({"action": "send", "value": 1}, key="ref-0", code=409)[0]["error"]
            == "receipt_expired"
        )
        t.mode("")
        assert t.post("inspect")[0]["revision"] == 5
        passed("Expired 16 MiB receipt cache still rejects a duplicate mutation")
    with trial() as t:
        for n in range(127):
            t.post("swap", source="a" * 32768)
        assert (
            t.req({"action": "swap", "source": "a" * 32768}, code=507)[0]["error"]
            == "history_full"
        )
        assert t.post("inspect")[0]["generation"] == 127
        passed("4 MiB encoded journal limit refuses new mutation before execution")
    passed("Every fixture host and worker process exited")


def main():
    parser = argparse.ArgumentParser(
        description="Test temporary copies on local loopback."
    )
    group = parser.add_mutually_exclusive_group()
    group.add_argument(
        "--native-only",
        action="store_true",
        help="check the bundled native engine and recovery",
    )
    group.add_argument(
        "--fixtures-only",
        action="store_true",
        help="check malformed replies, limits and isolation",
    )
    parser.add_argument(
        "--report", type=Path, help="optional new JSON file for the results"
    )
    opts = parser.parse_args()
    if opts.report and opts.report.exists():
        parser.error("Choose an unused report filename.")
    if not opts.fixtures_only:
        results["native"] = native_test()
        passed(
            "Two native worker kills, a stall, recovery, incident claim, resolve and rollback"
        )
    if not opts.native_only:
        fixtures()
    if opts.report:
        with opts.report.open("x", encoding="utf-8") as file:
            json.dump(results, file, indent=2)
            file.write("\n")
    print("PASS", len(results["checks"]), "checks")


if __name__ == "__main__":
    main()

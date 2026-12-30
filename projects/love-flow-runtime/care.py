"""Opt-in, local Flow incident responder. No credentials, file access or code changes."""
import argparse
import http.client
import json
import re
import sys
import uuid

class Responder:
    def __init__(self, port, owner):
        self.port = port
        self.owner = owner

    def request(self, method, path, data=None):
        # Direct loopback only, no proxy or redirects.
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=18)
        try:
            headers = {"Origin": f"http://127.0.0.1:{self.port}"}
            body = None
            if data is not None:
                body = json.dumps(data).encode()
                headers["Content-Type"] = "application/json"
                if data["action"] != "inspect":
                    headers["X-Love-Request"] = str(uuid.uuid4())
            conn.request(method, path, body, headers)
            reply = conn.getresponse()
            if reply.status != 200:
                raise RuntimeError(f"Local host refused request ({reply.status}). Re-inspect before retrying.")
            raw = reply.read(4194305)
            if len(raw) > 4194304:
                raise RuntimeError("Unexpected response size.")
            return json.loads(raw), int(reply.getheader("X-Love-Records"))
        finally:
            conn.close()

    def command(self, action, **args):
        return self.request("POST", "/command", {"action": action, **args})

    def handle(self):
        state, cursor = self.command("inspect")
        if not state["open"]:
            return "idle", state, cursor
        if state["owner"] and state["owner"] != self.owner:
            return "already assigned", state, cursor
        ticket = dict(owner=self.owner, incident=state["incident"], generation=state["generation"])
        if not state["owner"]:
            state, count = self.command("claim", **ticket)
            if not state["accepted"]:
                return "claim refused", state, cursor
            cursor = count
        if state["owner"] != self.owner or not state.get("incidentRecovered"):
            return "review required", state, cursor
        # Supervisor rechecks ownership, the incident and recovery status inside
        # the writer boundary and probes saved state without committing a send.
        state, count = self.command("resolve", name="recovered", **ticket)
        if state["accepted"] and state["ok"] and not state["open"]:
            return "recovery verified", state, count
        return "review required", state, cursor

    def run(self, once):
        while True:
            decision, state, cursor = self.handle()
            event = {k: state[k] for k in ("generation", "revision", "incident", "open", "owner", "fault")}
            print(json.dumps({"decision": decision, **event}, ensure_ascii=False), flush=True)
            if once:
                return
            while True:
                result, _ = self.request("GET", f"/changes?after={cursor}")
                if result["changed"]:
                    break

def main():
    parser = argparse.ArgumentParser(description="Assign unclaimed local Love incidents. Verify only successful automatic recovery.")
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--owner", required=True)
    parser.add_argument("--once", action="store_true", help="Inspect once, handle any current incident, then exit.")
    args = parser.parse_args()
    if not 0 < args.port < 65536:
        parser.error("Invalid local port.")
    if (len(args.owner) > 72 or args.owner == "value" or
            not all(re.fullmatch("[a-zA-Z_][a-zA-Z_0-9]*", part) for part in args.owner.split("."))):
        parser.error("Expected an ASCII Flow owner name.")
    try:
        Responder(args.port, args.owner).run(args.once)
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError, RuntimeError, http.client.HTTPException, KeyError, TypeError) as exc:
        sys.exit(f"Watcher stopped. Check the local host and inspect the open incident. {exc}")

if __name__ == "__main__":
    main()

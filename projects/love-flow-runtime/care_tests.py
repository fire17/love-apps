"""Local end-to-end tests for autonomous care. Only creates disposable hosts."""
from contextlib import contextmanager
from pathlib import Path
import json
import selectors
import subprocess
import sys
import unittest
from care import Responder

HERE = Path(__file__).resolve().parent
PYTHON = [sys.executable, "-B"]

@contextmanager
def child(*args):
    proc = subprocess.Popen([*PYTHON, *args], cwd=HERE, stdout=subprocess.PIPE, text=True)
    try:
        yield proc
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()
        proc.stdout.close()

def line(proc):
    with selectors.DefaultSelector() as poll:
        poll.register(proc.stdout, selectors.EVENT_READ)
        if not poll.select(timeout=5):
            raise AssertionError("Timeout waiting for local process")
        return proc.stdout.readline().strip()

class Care(unittest.TestCase):
    def setUp(self):
        server = child("server.py")
        self.host = server.__enter__()
        self.addCleanup(server.__exit__, None, None, None)
        self.port = line(self.host).rstrip("/").split(":")[-1]
        self.agent = Responder(int(self.port), "atlas")

    def apply(self, action, gen, source=None, value=0, ok=True):
        text = (HERE / (source + ".love")).read_text() if source else ""
        state, _ = self.agent.command(action, generation=gen, source=text, name="add", value=value)
        self.assertEqual(state["ok"], ok, state["message"])
        return state

    def test_waiting_responder_sees_recovery_and_probes(self):
        self.apply("swap", 0, "stock")
        self.apply("send", 1, value=1)
        self.apply("swap", 1, "fault")
        with child("care.py", "--owner", "atlas", "--port", self.port) as watcher:
            self.assertEqual(json.loads(line(watcher))["decision"], "idle")
            result = self.apply("send", 2, value=2)
            self.assertTrue(result["healed"])
            verified = json.loads(line(watcher))
            self.assertEqual(verified["decision"], "recovery verified")
            self.assertEqual(verified["owner"], "atlas")
            self.assertFalse(verified["open"])
        state, changes = self.agent.command("inspect")
        self.assertEqual(changes, 6)
        self.assertEqual(state["revision"], 2)
        self.assertEqual(state["states"][0]["value"], 3)
        self.assertFalse(state["open"])

    def test_unrecovered_requires_operator_and_cannot_be_stolen(self):
        self.apply("swap", 0, "fault")
        self.apply("send", 1, value=1)
        self.apply("send", 1, value=2, ok=False)
        for owner, expected in (("atlas", "review required"), ("basil", "already assigned")):
            result = subprocess.check_output([*PYTHON, "care.py", "--port", self.port, "--owner", owner,
                                              "--once"], cwd=HERE, text=True, timeout=5)
            self.assertEqual(json.loads(result)["decision"], expected)
        state, count = self.agent.command("inspect")
        self.assertEqual(count, 4)
        self.assertEqual(state["owner"], "atlas")
        self.assertTrue(state["open"])
        self.assertEqual(state["states"][0]["value"], 1)
        self.apply("swap", 1, "stock")
        self.assertEqual(self.agent.handle()[0], "review required")
        state, _ = self.agent.command("resolve", generation=2, incident=1, owner="atlas")
        self.assertTrue(state["accepted"])
        self.assertEqual(state["revision"], 1)

    def test_unattended_command_is_guarded_at_commit(self):
        self.apply("swap", 0, "stock")
        self.apply("send", 1, value=1)
        self.apply("swap", 1, "fault")
        self.apply("send", 2, value=2)
        self.agent.command("claim", owner="atlas", incident=1, generation=3)
        self.apply("send", 3, value=1000000000, ok=False)
        state, _ = self.agent.command("resolve", name="recovered", owner="atlas", incident=1, generation=3)
        self.assertTrue(state["open"])
        self.assertFalse(state["accepted"])
        self.assertFalse(state["incidentRecovered"])

if __name__ == "__main__":
    unittest.main(verbosity=2)

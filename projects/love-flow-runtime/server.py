#!/usr/bin/env python3
"""Single-machine Love Flow host. Run with Python 3.9+ on macOS or Linux."""
import argparse
from collections import OrderedDict
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import selectors
import signal
import socket
import stat
import subprocess
import threading
import time

ROOT = Path(__file__).resolve().parent
LOCAL = '127.0.0.1'
MiB = 1024 * 1024
BODY, SOURCE, REPLY = 256 * 1024, 32 * 1024, 4 * MiB
RECORDS, JOURNAL, RECEIPTS = 2048, 4 * MiB, 16 * MiB
ACTION_LIMIT, REPLAY_LIMIT = 3.0, 8.0
WATCH_LIMIT, WATCH_SECONDS = 4, 12
MUTATIONS = {'swap', 'send', 'rollback', 'claim', 'resolve'}
ACTIONS = MUTATIONS | {'inspect', 'simulate', 'check'}
DEFAULT = dict(action='inspect', source='', name='', value=0, generation=0, owner='', incident=0)
REQUEST_ID = re.compile(r'[A-Za-z0-9._:-]{1,100}')
FILE = re.compile(r'/(index\.html|[a-zA-Z0-9][a-zA-Z0-9._-]{0,126}\.(?:css|js|love))')
TYPES = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.love': 'text/plain'}


class Refusal(Exception):
    def __init__(self, status, code, message, retry=False):
        self.status, self.code, self.message = status, code, message
        self.retry = retry


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode('utf-8')


def unique(pairs):
    out = dict(pairs)
    if len(out) != len(pairs):
        raise ValueError('duplicate key')
    return out


def invalid_number(_):
    raise ValueError('nonfinite number')


def parse(raw):
    return json.loads(raw.decode('utf-8'), object_pairs_hook=unique, parse_constant=invalid_number)


def command(raw):
    try:
        obj = parse(raw)
        if type(obj) is not dict or obj.keys() - DEFAULT.keys():
            raise ValueError()
        obj = {**DEFAULT, **obj}
        if any(type(obj[k]) is not type(v) for k, v in DEFAULT.items()) or obj['action'] not in ACTIONS:
            raise ValueError()
        if len(obj['source'].encode('utf-8')) > SOURCE:
            raise Refusal(413, 'source_limit', 'Keep the Love source at or below 32 KiB.')
        if any(len(obj[k].encode('utf-8')) > 256 for k in ('name', 'owner')):
            raise ValueError()
        if not -(2**63) <= obj['value'] < 2**63 or not all(0 <= obj[k] < 2**64 for k in ('generation', 'incident')):
            raise ValueError()
        return obj['action'], encode(obj) + b'\n'
    except (ValueError, TypeError, RecursionError, OverflowError):
        raise Refusal(400, 'invalid_command', 'Check the action and the command fields.') from None


class EngineFault(Exception):
    pass


class Diverged(EngineFault):
    pass


def exchange(proc, line, deadline):
    """Bound both pipe directions. A worker that never reads can also hang."""
    out = bytearray()
    remaining = memoryview(line)
    with selectors.DefaultSelector() as poll:
        poll.register(proc.stdin, selectors.EVENT_WRITE)
        poll.register(proc.stdout, selectors.EVENT_READ)
        while True:
            wait = deadline - time.monotonic()
            if wait <= 0:
                raise TimeoutError()
            for key, mask in poll.select(wait):
                try:
                    if mask & selectors.EVENT_WRITE:
                        n = os.write(key.fd, remaining[:65536])
                        if not n:
                            raise EngineFault()
                        remaining = remaining[n:]
                        if not remaining:
                            poll.unregister(proc.stdin)
                    else:
                        chunk = os.read(key.fd, 65536)
                        if not chunk or remaining or len(out) + len(chunk) > REPLY + 1:
                            raise EngineFault()
                        out.extend(chunk)
                        if b'\n' not in chunk:
                            continue
                        if chunk.count(b'\n') != 1 or not chunk.endswith(b'\n'):
                            raise EngineFault()
                        raw = bytes(out[:-1])
                        try:
                            result = parse(raw)
                            if (type(result) is not dict or type(result.get('accepted')) is not bool
                                    or type(result.get('ok')) is not bool):
                                raise ValueError()
                        except (ValueError, TypeError, RecursionError, OverflowError):
                            raise EngineFault() from None
                        if time.monotonic() > deadline:
                            raise TimeoutError()
                        owner = result.get('owner')
                        agent = owner if type(owner) is str and re.fullmatch(r'[A-Za-z0-9_.-]{1,128}', owner) else 'operator'
                        return raw, result['accepted'], agent
                except BlockingIOError:
                    continue


class Changes:
    """Wait on a private wakeup socket and the HTTP client, never on the engine."""
    def __init__(self):
        self.lock = threading.Lock()
        self.waiters = set()
        self.count = 0
        self.stopping = False

    def notify(self, count=None):
        with self.lock:
            if count is None:
                self.stopping = True
            else:
                self.count = count
            for wake in self.waiters:
                try:
                    wake.send(b'.')
                except OSError:
                    pass  # Already readable, or the requester has gone away.

    def wait(self, after, connection):
        reader, writer = socket.socketpair()
        with reader, writer, selectors.DefaultSelector() as poll:
            writer.setblocking(False)
            poll.register(reader, selectors.EVENT_READ)
            poll.register(connection, selectors.EVENT_READ)
            with self.lock:
                if self.stopping:
                    return None
                if self.count != after:
                    return self.count
                if len(self.waiters) >= WATCH_LIMIT:
                    raise Refusal(429, 'watch_limit', 'Four views are waiting. Try again shortly.')
                self.waiters.add(writer)
            try:
                if any(key.fileobj is connection for key, _ in poll.select(WATCH_SECONDS)):
                    return None  # A disconnected client releases capacity immediately.
                with self.lock:
                    return None if self.stopping else self.count
            finally:
                with self.lock:
                    self.waiters.remove(writer)


class Supervisor:
    def __init__(self):
        self.lock = threading.Lock()
        self.proc = None
        self.starts = self.replayed = self.log_size = self.cache_size = 0
        self.log = []
        self.ids = {}
        self.cache = OrderedDict()
        self.closed = False
        self.changes = Changes()

    def headers(self, agent='operator', retry=False, duplicate=False):
        return {'X-Love-Restarts': str(max(0, self.starts - 1)), 'X-Love-Replayed': str(self.replayed),
                'X-Love-Agent': agent, 'X-Love-Retry': str(int(retry)),
                'X-Love-Duplicate': str(int(duplicate)), 'X-Love-Records': str(len(self.log))}

    def discard(self):
        p, self.proc = self.proc, None
        if p:
            # The only process group created here belongs to this exact child.
            if p.poll() is None:
                try:
                    os.killpg(p.pid, signal.SIGKILL)
                except (PermissionError, ProcessLookupError):
                    p.kill()
            p.stdin.close()
            p.stdout.close()
            p.wait(timeout=1)

    def close(self):
        self.changes.notify()
        with self.lock:
            self.closed = True
            self.discard()

    def start(self):
        engine = ROOT / 'engine'
        if not stat.S_ISREG(engine.lstat().st_mode):
            raise OSError('engine missing')
        self.proc = subprocess.Popen([str(engine)], cwd=str(ROOT), stdin=subprocess.PIPE,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=0, close_fds=True,
            start_new_session=True, env={'PATH': '/usr/bin:/bin', 'LANG': 'C', 'LC_ALL': 'C'})
        self.starts += 1
        self.replayed = 0
        os.set_blocking(self.proc.stdin.fileno(), False)
        os.set_blocking(self.proc.stdout.fileno(), False)
        deadline = time.monotonic() + REPLAY_LIMIT
        for line, digest in self.log:
            raw, accepted, _ = exchange(self.proc, line, min(deadline, time.monotonic() + ACTION_LIMIT))
            if not accepted or sha256(raw).digest() != digest:
                raise Diverged()
        self.replayed = len(self.log)

    def remember(self, line, raw, key, agent):
        self.log.append((line, sha256(raw).digest()))
        self.log_size += len(line)
        if not key:
            return
        self.ids[key] = sha256(line).digest()
        while self.cache_size + len(raw) > RECEIPTS:
            _, (old, _) = self.cache.popitem(last=False)
            self.cache_size -= len(old)
        self.cache[key] = (raw, agent)
        self.cache_size += len(raw)

    def request(self, action, line, key):
        if not self.lock.acquire(timeout=2):
            raise Refusal(503, 'busy', 'The engine is busy. Wait and inspect the current plan.')
        try:
            if self.closed:
                raise Refusal(503, 'stopped', 'The local server is stopping.')
            if key and key in self.ids:
                if self.ids[key] != sha256(line).digest():
                    raise Refusal(409, 'id_conflict', 'This request ID belongs to a different command.')
                if key not in self.cache:
                    raise Refusal(409, 'receipt_expired', 'This command was already recorded. Inspect the current plan.')
                raw, owner = self.cache[key]
                return raw, self.headers(owner, duplicate=True)
            if action in MUTATIONS and (len(self.log) >= RECORDS or self.log_size + len(line) > JOURNAL):
                raise Refusal(507, 'history_full', 'Local history is full. Copy your source before restarting the host.')
            for attempt in range(2):
                try:
                    if self.proc is None:
                        self.start()
                    raw, accepted, owner = exchange(self.proc, line, time.monotonic() + ACTION_LIMIT)
                except (OSError, EngineFault) as exc:
                    self.discard()
                    if isinstance(exc, Diverged):
                        raise Refusal(503, 'replay_mismatch', 'Restored results differed. No new result was committed.', attempt)
                    if not attempt:
                        continue
                    if isinstance(exc, TimeoutError):
                        raise Refusal(504, 'engine_timeout', 'The local engine did not answer in time.', attempt)
                    raise Refusal(503, 'engine_unavailable', 'Check the local engine and try inspecting again.', attempt)
                if accepted and action in MUTATIONS:
                    self.remember(line, raw, key, owner)
                    self.changes.notify(len(self.log))
                return raw, self.headers(owner, retry=attempt)
        finally:
            self.lock.release()


class LocalHost(ThreadingHTTPServer):
    # One command at a time, at most twelve request threads including readers.
    daemon_threads = False
    request_queue_size = 12

    def __init__(self, port):
        self.worker = Supervisor()
        self.slots = threading.BoundedSemaphore(12)
        super().__init__((LOCAL, port), Handler)
        self.authority = LOCAL + ':' + str(self.server_port)
        self.origin = 'http://' + self.authority

    def process_request(self, request, address):
        if not self.slots.acquire(False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, address)
        except BaseException:
            self.slots.release()
            raise

    def process_request_thread(self, request, address):
        try:
            super().process_request_thread(request, address)
        finally:
            self.slots.release()

    def handle_error(self, request, client_address):
        # Keep client data, commands and native diagnostics off the console.
        pass


class Handler(BaseHTTPRequestHandler):
    server_version = 'LoveFlow'
    sys_version = ''
    timeout = 5

    def handle(self):
        # The socket timeout alone resets on each byte. Cap the whole upload,
        # then let the worker enforce its own separate execution deadlines.
        def end_read():
            try:
                self.connection.shutdown(socket.SHUT_RD)
            except OSError:
                pass
        self.upload = threading.Timer(self.timeout, end_read)
        self.upload.daemon = True
        self.upload.start()
        try:
            super().handle()
        finally:
            self.upload.cancel()

    def log_message(self, *args):
        pass

    def reply(self, status, data, kind='application/json', extra=None):
        self.close_connection = True
        self.send_response(status)
        self.send_header('Content-Type', kind + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Connection', 'close')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    def refuse(self, error):
        data = encode(dict(accepted=False, ok=False, error=error.code, message=error.message))
        self.reply(error.status, data, extra=self.server.worker.headers(retry=error.retry))

    def send_error(self, code, message=None, explain=None):
        self.refuse(Refusal(code, 'request_refused', 'Unsupported HTTP request.'))

    def check_host(self):
        if self.headers.get_all('Host') != [self.server.authority]:
            raise Refusal(403, 'host', 'Use the local address printed by this server.')
        if not self.raw_requestline.split()[1].startswith(b'/') or self.raw_requestline.split()[1].startswith(b'//'):
            raise Refusal(400, 'path', 'Use a local path.')

    def do_GET(self):
        try:
            self.check_host()
            watch = re.fullmatch(r'/changes\?after=(0|[1-9][0-9]{0,8})', self.path)
            if self.command == 'GET' and watch:
                self.upload.cancel()
                if (self.headers.get_all('Origin', [self.server.origin]) != [self.server.origin] or
                        self.headers.get_all('Sec-Fetch-Site', ['same-origin']) != ['same-origin']):
                    raise Refusal(403, 'origin', 'Open the local application in this browser.')
                after = int(watch[1])
                count = self.server.worker.changes.wait(after, self.connection)
                if count is not None:
                    self.reply(200, encode(dict(records=count, changed=count != after)),
                               extra={'X-Love-Records': str(count)})
                return
            if self.path == '/favicon.ico':
                return self.reply(204, b'')
            match = FILE.fullmatch('/index.html' if self.path == '/' else self.path)
            if not match:
                raise Refusal(404, 'not_found', 'No such file.')
            target = ROOT / match[1]
            try:
                with os.fdopen(os.open(target, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW), 'rb') as f:
                    info = os.fstat(f.fileno())
                    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size > REPLY:
                        raise Refusal(404, 'not_found', 'No such file.')
                    data = f.read(REPLY + 1)
                    if len(data) > REPLY:
                        raise Refusal(413, 'static_limit', 'Local file exceeds 4 MiB.')
            except OSError:
                raise Refusal(404, 'not_found', 'No such file.')
            self.reply(200, data, TYPES[target.suffix])
        except Refusal as exc:
            self.refuse(exc)

    do_HEAD = do_GET

    def do_POST(self):
        try:
            self.check_host()
            h = self.headers
            if self.path != '/command':
                raise Refusal(404, 'not_found', 'No such endpoint.')
            if h.get_all('Origin') != [self.server.origin] or h.get_all('Sec-Fetch-Site', ['same-origin']) != ['same-origin']:
                raise Refusal(403, 'origin', 'Open the local application in this browser.')
            media = h.get_all('Content-Type', [])
            if len(media) != 1 or not re.fullmatch(r'application/json(?:\s*;\s*charset=utf-8)?', media[0], re.I):
                raise Refusal(415, 'format', 'Send application/json encoded as UTF-8.')
            if any(k in h for k in ('Transfer-Encoding', 'Content-Encoding', 'Expect')):
                raise Refusal(400, 'framing', 'Send a single unencoded JSON body.')
            lengths = h.get_all('Content-Length', [])
            if len(lengths) != 1 or not re.fullmatch(r'[0-9]{1,9}', lengths[0]):
                raise Refusal(400, 'length', 'Send a single Content-Length.')
            size = int(lengths[0])
            if size > BODY:
                raise Refusal(413, 'request_limit', 'Keep the encoded request at or below 256 KiB.')
            keys = h.get_all('X-Love-Request', [])
            if len(keys) > 1 or keys and not REQUEST_ID.fullmatch(keys[0]):
                raise Refusal(400, 'identifier', 'Invalid request ID.')
            raw = self.rfile.read(size)
            self.upload.cancel()
            if len(raw) != size:
                raise Refusal(400, 'incomplete', 'Incomplete request.')
            action, line = command(raw)
            data, headers = self.server.worker.request(action, line, keys[0] if keys else None)
            self.reply(200, data, extra=headers)
        except Refusal as exc:
            self.refuse(exc)


def main():
    args = argparse.ArgumentParser(description='Serve Love Flow on this computer.')
    args.add_argument('--port', type=int, default=0)
    args.add_argument('--open', action='store_true', help='open the local page in the default browser')
    options = args.parse_args()
    if not 0 <= options.port <= 65535:
        args.error('Port must be between 0 and 65535.')
    host = LocalHost(options.port)
    stop = threading.Event()
    def finish(*_):
        stop.set()
    for signum in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        signal.signal(signum, finish)
    try:
        host.timeout = 0.25
        url = host.origin + '/'
        print(url, flush=True)
        if options.open:
            import webbrowser
            webbrowser.open(url)
        while not stop.is_set():
            host.handle_request()
    finally:
        host.worker.close()
        host.server_close()


if __name__ == '__main__':
    main()

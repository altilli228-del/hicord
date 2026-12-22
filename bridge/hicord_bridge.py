#!/usr/bin/env python3
"""Project Plaza bridge: pairs a server machine with the Vercel backend.

What it does:
  1. Pairs this machine with the Vercel backend using a one-time pairing code.
     The backend returns a node token, the shared database URL and secrets.
  2. Opens a Cloudflare quick tunnel to the local gateway/voice worker port.
  3. Starts the gateway + voice worker (dist_server/bridge.js) with Node.
  4. Keeps both processes alive and restarts them when they stop.

Usage (from the Project Plaza folder on the paired machine):
  python bridge/hicord_bridge.py --backend https://your-project-plaza.vercel.app --code PAIRCODE

Environment variables can be used instead of flags: HICORD_BACKEND_URL,
HICORD_BRIDGE_PAIR_CODE, HICORD_BRIDGE_NAME.
"""

import argparse
import json
import os
import re
import signal
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request

TUNNEL_RE = re.compile(r"https://[a-z0-9.-]+\.trycloudflare\.com", re.IGNORECASE)


def log(message):
    print(f"[Project Plaza bridge] {message}", flush=True)


def post_json(url, body, token=None, timeout=30):
    data = json.dumps(body).encode("utf-8")
    headers = {"content-type": "application/json"}
    if token:
        headers["authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        raw = error.read().decode("utf-8", errors="replace")
        try:
            return error.code, json.loads(raw)
        except ValueError:
            return error.code, {"message": raw}


def resolve_paths(args):
    here = os.path.dirname(os.path.abspath(__file__))
    hicord_dir = os.path.dirname(here)
    server_dir = args.server_dir or os.path.join(hicord_dir, "server")
    node = args.node
    if not node:
        bundled = os.path.join(hicord_dir, "node.exe")
        node = bundled if os.path.exists(bundled) else "node"
    cloudflared = args.cloudflared
    if not cloudflared:
        bundled = os.path.join(hicord_dir, "cloudflared.exe")
        cloudflared = bundled if os.path.exists(bundled) else "cloudflared"
    return server_dir, node, cloudflared


def pair(backend, code, name):
    status, payload = post_json(f"{backend}/api/bridge/pair", {"code": code, "name": name})
    if status != 200:
        message = payload.get("message") if isinstance(payload, dict) else str(payload)
        raise RuntimeError(f"Pairing failed ({status}): {message}")
    return payload


def start_tunnel(cloudflared, local_url, attempts=8):
    for attempt in range(1, attempts + 1):
        log(f"Opening Cloudflare tunnel to {local_url} (attempt {attempt}/{attempts})...")
        process = subprocess.Popen(
            [cloudflared, "tunnel", "--url", local_url, "--no-autoupdate"],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )
        deadline = time.time() + 60
        found = None
        while time.time() < deadline:
            line = process.stdout.readline()
            if not line and process.poll() is not None:
                break
            match = TUNNEL_RE.search(line or "")
            if match:
                found = match.group(0)
                break
        if found:
            # keep draining output in the background
            import threading

            def drain(stream, proc):
                try:
                    for _ in stream:
                        pass
                except Exception:
                    pass

            threading.Thread(target=drain, args=(process.stdout, process), daemon=True).start()
            log(f"Tunnel URL: {found}")
            return process, found
        kill_process(process)
        log("No tunnel URL from cloudflared, retrying...")
        time.sleep(2)
    raise RuntimeError("cloudflared did not give a public URL")


def kill_process(process):
    if process is None or process.poll() is not None:
        return
    try:
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/pid", str(process.pid), "/T", "/F"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        else:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
    except Exception:
        pass


def start_worker(node, server_dir, env):
    log("Starting gateway/voice worker...")
    return subprocess.Popen(
        [node, "dist_server/bridge.js"],
        cwd=server_dir,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )


def main():
    parser = argparse.ArgumentParser(description="Pair this machine with a Project Plaza Vercel backend.")
    parser.add_argument("--backend", default=os.environ.get("HICORD_BACKEND_URL", ""), help="Backend URL, e.g. https://hicord.vercel.app")
    parser.add_argument("--code", default=os.environ.get("HICORD_BRIDGE_PAIR_CODE", ""), help="Pairing code (HICORD_BRIDGE_PAIR_CODE)")
    parser.add_argument("--name", default=os.environ.get("HICORD_BRIDGE_NAME", socket.gethostname()), help="Name shown for this machine")
    parser.add_argument("--server-dir", default=None, help="Path to hicord/server (default: next to this script)")
    parser.add_argument("--node", default=None, help="Node executable (default: bundled node.exe or node)")
    parser.add_argument("--cloudflared", default=None, help="cloudflared executable")
    parser.add_argument("--port", type=int, default=1337, help="Local worker port (default 1337)")
    parser.add_argument("--no-tunnel", action="store_true", help="Do not open a tunnel; use --local-url")
    parser.add_argument("--local-url", default=None, help="Public URL of this machine when --no-tunnel is used")
    args = parser.parse_args()

    if not args.backend:
        parser.error("--backend is required (or set HICORD_BACKEND_URL)")
    if not args.code:
        parser.error("--code is required (or set HICORD_BRIDGE_PAIR_CODE)")
    backend = args.backend.rstrip("/")
    server_dir, node, cloudflared = resolve_paths(args)
    if not os.path.isdir(server_dir):
        raise SystemExit(f"Server folder not found: {server_dir}")
    if not os.path.exists(os.path.join(server_dir, "dist_server", "bridge.js")):
        raise SystemExit(f"Bridge worker not found in {server_dir}/dist_server/bridge.js")

    log(f"Pairing with {backend} as '{args.name}'...")
    paired = pair(backend, args.code, args.name)
    token = paired["token"]
    log(f"Paired. Node id: {paired['node_id']}")

    env = os.environ.copy()
    env.update(
        {
            "NODE_ENV": "production",
            "HICORD_BACKEND_URL": backend,
            "HICORD_BRIDGE_TOKEN": token,
            "HICORD_BRIDGE_NAME": args.name,
            "HICORD_BRIDGE_PORT": str(args.port),
            "HICORD_DATABASE_URL": paired.get("database_url", ""),
        }
    )
    paired_config = paired.get("config") or {}
    if paired_config.get("token_secret"):
        env["HICORD_TOKEN_SECRET"] = paired_config["token_secret"]
    if paired_config.get("ack_secret"):
        env["HICORD_ACK_SECRET"] = paired_config["ack_secret"]

    tunnel = None
    worker = None
    stopping = False

    def shutdown(*_):
        nonlocal stopping
        if stopping:
            return
        stopping = True
        log("Stopping...")
        kill_process(worker)
        kill_process(tunnel)
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)
    if os.name == "nt":
        try:
            signal.signal(signal.SIGBREAK, shutdown)
        except Exception:
            pass

    local_url = f"http://127.0.0.1:{args.port}"
    try:
        while not stopping:
            if args.no_tunnel:
                public_url = (args.local_url or local_url).rstrip("/")
            else:
                tunnel, public_url = start_tunnel(cloudflared, local_url)
            env["HICORD_PUBLIC_URL"] = public_url
            worker = start_worker(node, server_dir, env)
            log(f"Worker running. Public URL: {public_url}")
            log("Keep this window open. Press Ctrl+C to stop.")

            while not stopping:
                line = worker.stdout.readline() if worker.stdout else ""
                if line:
                    print(f"[worker] {line.rstrip()}", flush=True)
                if worker.poll() is not None:
                    log(f"Worker exited with code {worker.returncode}; restarting...")
                    break
                if tunnel is not None and tunnel.poll() is not None:
                    log("Tunnel closed; reopening...")
                    break
                if not line:
                    time.sleep(0.1)
            kill_process(worker)
            worker = None
            kill_process(tunnel)
            tunnel = None
            time.sleep(2)
    finally:
        if not stopping:
            shutdown()


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as error:
        print(f"[Project Plaza bridge] ERROR: {error}", file=sys.stderr)
        sys.exit(1)

"""Measure built SPDpage on three isolated synthetic configurations (no live integrations).
Usage: python3 scripts/dev-finish-smoke.py .next/standalone --seconds 60
Copy public, src/skeleton and .next/static into standalone first, as the image does.
Requires Playwright, PyYAML and a local Chromium executable.
"""
import argparse
import json
import os
import platform
import shutil
import socket
import statistics
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

import yaml
from playwright.sync_api import sync_playwright


def dump(path, value):
    path.write_text(yaml.safe_dump(value, sort_keys=False), encoding="utf-8")


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def proc_stat(pid):
    stat = Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()
    rss = int(stat[21]) * os.sysconf("SC_PAGE_SIZE")
    cpu = (int(stat[11]) + int(stat[12])) / os.sysconf("SC_CLK_TCK")
    return rss, cpu


def run(server, browser, tiles, hosts, seconds):
    with tempfile.TemporaryDirectory(prefix="spdpage-benchmark-") as work:
        config = Path(work)
        dump(config / "services.yaml", [
            {f"Host {group + 1}": [
                {f"Test service {i + 1}": {"href": f"https://service-{i + 1}.example.invalid/",
                                           "description": "Synthetic shortcut"}}
                for i in range(group, tiles, max(hosts, 1))]}
            for group in range(hosts)
        ] if hosts else [])
        dump(config / "bookmarks.yaml", [{"Test": [{"Example": [{"abbr": "EX", "href": "https://example.invalid/"}]}]}])
        dump(config / "widgets.yaml", [])
        dump(config / "settings.yaml", {"title": "SPDpage benchmark", "language": "en", "hideVersion": True})
        dump(config / "hosts.yaml", [{f"Host {i + 1}": {"type": "local", "disks": []}} for i in range(hosts)])
        (config / "spdpage").mkdir()
        (config / "spdpage" / "appearance.json").write_text(json.dumps({"theme": "nebula"}))
        listen = port()
        url = f"http://127.0.0.1:{listen}"
        log = config / "server.log"
        with log.open("w") as log_file:
            started = time.monotonic()
            process = subprocess.Popen(
                ["node", "server.js"], cwd=server,
                stdout=log_file, stderr=subprocess.STDOUT,
                env={**os.environ, "PORT": str(listen), "HOSTNAME": "127.0.0.1",
                     "HOMEPAGE_ALLOWED_HOSTS": f"127.0.0.1:{listen}", "HOMEPAGE_CONFIG_DIR": str(config),
                     "SPDPAGE_NO_WIZARD": "1", "NEXT_TELEMETRY_DISABLED": "1"})
            try:
                for _ in range(120):
                    if process.poll() is not None:
                        raise RuntimeError(log.read_text()[-3000:])
                    try:
                        with urllib.request.urlopen(url + "/api/healthcheck", timeout=1) as resp:
                            if resp.status == 200:
                                break
                    except OSError:
                        time.sleep(.25)
                else:
                    raise RuntimeError("health check timeout")
                startup = time.monotonic() - started
                context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
                errors = []
                hits = []
                context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url + "/") else route.abort())
                page = context.new_page()
                page.on("pageerror", lambda err: errors.append(str(err)))
                page.on("request", lambda req: hits.append(time.monotonic()) if req.url.startswith(url + "/api/") else None)
                loads = []
                for i in range(5):
                    s = time.monotonic()
                    response = page.goto(url, wait_until="domcontentloaded")
                    if not response or response.status != 200:
                        raise RuntimeError("dashboard unavailable")
                    page.locator("#footer .sp-footer-button").first.wait_for(timeout=15000)
                    if tiles:
                        target = page.locator(f'a[href*="service-{tiles}.example.invalid"]').first
                        try:
                            target.wait_for(state="attached", timeout=15000)
                        except Exception:
                            data = page.request.get(url + "/api/services").json()
                            print("Fixture API groups:", [(group.get("name"), len(group.get("services", []))) for group in data], flush=True)
                            print(page.locator("body").inner_text()[:1000], flush=True)
                            raise
                    loads.append(round((time.monotonic() - s) * 1000, 1))
                hits.clear()
                rss0, cpu0 = proc_stat(process.pid)
                t0 = time.monotonic()
                page.wait_for_timeout(seconds * 1000)
                rss1, cpu1 = proc_stat(process.pid)
                elapsed = time.monotonic() - t0
                api_calls = len(hits)
                desktop_overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                page.set_viewport_size({"width": 390, "height": 844})
                page.wait_for_timeout(500)
                mobile_overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                context.close()
                return {"tiles": tiles, "synthetic_local_hosts": hosts, "startup_s": round(startup, 2),
                        "cold_navigation_ms": loads[0], "warm_navigation_ms": loads[1:],
                        "warm_median_ms": statistics.median(loads[1:]),
                        "rss_mib_before": round(rss0 / 2**20, 1), "rss_mib_after": round(rss1 / 2**20, 1),
                        "cpu_percent_one_core": round(100 * (cpu1 - cpu0) / elapsed, 2),
                        "api_calls": api_calls, "measurement_seconds": round(elapsed, 2),
                        "desktop_overflow": desktop_overflow, "mobile_overflow": mobile_overflow,
                        "page_errors": errors}
            finally:
                process.terminate()
                try:
                    process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("server", type=Path)
    parser.add_argument("--seconds", type=int, default=60)
    args = parser.parse_args()
    if args.seconds < 1:
        parser.error("--seconds must be positive")
    data = {"platform": platform.platform(), "architecture": platform.machine(), "cpus": os.cpu_count(),
            "note": "Synthetic shortcuts and repeated local host metrics; no real NAS or external integrations.",
            "runs": []}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("SPDPAGE_CHROMIUM") or shutil.which("google-chrome") or shutil.which("chromium"),
                                      args=["--no-sandbox"])
        for tiles, hosts in [(0, 0), (61, 2), (200, 10)]:
            data["runs"].append(run(args.server.resolve(), browser, tiles, hosts, args.seconds))
        browser.close()
    print(json.dumps(data, indent=2))
    if any(r["page_errors"] or r["desktop_overflow"] or r["mobile_overflow"] for r in data["runs"]):
        raise SystemExit(1)

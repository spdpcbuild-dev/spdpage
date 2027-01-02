"""Actual SPDpage browser widget gallery, using fixture responses at UI API boundary.

Run against a built standalone folder (same layout as scripts/screenshots.py), or
pass --dev and the source directory to launch Next's development server.
No network/service credentials are used; non-local browser traffic is aborted.
Requires Playwright, Pillow and PyYAML. Chromium path may be set via CHROMIUM.
"""
import argparse
from datetime import datetime, timezone
import json
import os
import subprocess
import tempfile
import time
import urllib.parse
from pathlib import Path

import yaml
from PIL import Image
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("server", type=Path)
parser.add_argument("--dev", action="store_true")
parser.add_argument("--turbopack", action="store_true", help="Use Next development Turbopack")
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--port", type=int, default=3997)
parser.add_argument("--compact", action="store_true", help="SPDpage native compact-only comparison")
selection = parser.add_mutually_exclusive_group()
selection.add_argument("--widget", help="Capture a single widget at desktop viewport")
selection.add_argument("--mobile-widget", help="Capture a single widget at 390px viewport")
selection.add_argument("--settings-widget", choices=("netdata",), help="Capture a real Netdata configuration editor in batch 4")
parser.add_argument("--upstream", action="store_true", help="Capture unmodified Homepage compact widgets")
parser.add_argument("--components", action="store_true", help="Run selected genuine components in the lightweight Vite harness")
parser.add_argument("--icon-root", type=Path, help="SPDpage packed icon directory for offline upstream comparison")
args = parser.parse_args()
out = args.out.resolve()
out.mkdir(parents=True, exist_ok=True)
server = args.server.resolve()
port = args.port
base = f"http://127.0.0.1:{port}"
icon_root = args.icon_root or (server / "public/spdpage/icons")
icon_index = json.loads((icon_root / "index.json").read_text())
icon_pack = icon_root / "pack.bin"
from widget_gallery_media_fixtures import TYPES as types, GROUPS as groups

if args.upstream:
    # The pinned Homepage has no HBM service widget; do not synthesize a counterpart.
    types = {name: item for name, item in types.items() if item.get("upstream", True)}

if args.settings_widget and (not args.components or args.upstream or True):
    parser.error("--settings-widget requires --components --batch 4 and SPDpage")
if args.widget or args.mobile_widget or args.settings_widget:
    types = {name: item for name, item in types.items() if item["type"] == (args.widget or args.mobile_widget or args.settings_widget)}
    if len(types) != 1:
        parser.error("--widget or --mobile-widget must name one available type in the selected batch")

groups = {group: [name for name in names if name in types] for group, names in groups.items()}
groups = {group: names for group, names in groups.items() if names}

def service(name):
    item = types[name]
    return {name: {"icon": item["icon"] + ".png", "href": "http://example.test", "description": "Fixture",
                   "widget": {"type": item["type"], "url": "http://example.test",
                              "username": "demo", "password": "demo", "key": "demo",
                              **({} if args.upstream else {"extended": True}), **item["options"]}}}


def main():
    unknown = set()
    seen = set()
    errors = []
    scene = {}
    summaries = []
    with tempfile.TemporaryDirectory(prefix="spd-widget-gallery-") as directory:
        config = Path(directory)
        (config / "spdpage").mkdir()

        def write(name, data):
            (config / name).write_text(yaml.safe_dump(data, sort_keys=False, allow_unicode=True))

        write("services.yaml", [{group: [service(name) for name in names]} for group, names in groups.items()])
        for name in ["bookmarks.yaml", "widgets.yaml", "hosts.yaml"]:
            write(name, [])
        write("settings.yaml", {"title": "Widget gallery", "language": "en", "disableUpdateCheck": True,
                                "theme": "dark", "color": "slate", "layout": {g: {"style": "row", "columns": 2} for g in groups}})
        (config / "spdpage" / "appearance.json").write_text(json.dumps({"theme": "nebula", "status": "hide"}))
        env = {**os.environ, "PORT": str(port), "HOSTNAME": "127.0.0.1",
               "HOMEPAGE_ALLOWED_HOSTS": f"127.0.0.1:{port},localhost:{port}",
               "HOMEPAGE_CONFIG_DIR": str(config), "NEXT_TELEMETRY_DISABLED": "1"}
        cmd = (["node", "node_modules/next/dist/bin/next", "dev", "--turbopack" if args.turbopack else "--webpack", "-p", str(port), "-H", "127.0.0.1"]
               if args.dev else ["node", "server.js"])
        if args.components:
            vite = next(server.glob("node_modules/.pnpm/vite@*/node_modules/vite/bin/vite.js"))
            cmd = ["node", str(vite), "--config", "scripts/widget-gallery-media-ui/vite.config.mjs", "--host", "127.0.0.1", "--port", str(port), "--strictPort"]
        log = (out / "server.log").open("w")
        proc = subprocess.Popen(cmd, cwd=server, env=env, stdout=log, stderr=subprocess.STDOUT)

        def mock(route):
            url = urllib.parse.urlparse(route.request.url)
            q = dict(urllib.parse.parse_qsl(url.query))
            if url.hostname == "cdn.jsdelivr.net":
                icon = url.path.rsplit("/", 1)[-1].split(".")[0]
                if icon not in icon_index:
                    return route.fulfill(status=404, body="No fixture icon")
                offset, size, _ = icon_index[icon]
                with icon_pack.open("rb") as packed:
                    packed.seek(offset)
                    return route.fulfill(content_type="image/webp", body=packed.read(size))
            if url.netloc != f"127.0.0.1:{port}":
                return route.abort()
            if url.path == "/gallery-fixture":
                return route.fulfill(json={"groups": groups, "types": types, **scene})
            if url.path.startswith("/gallery-icon/"):
                icon = url.path.rsplit("/", 1)[-1].split(".")[0]
                offset, size, _ = icon_index[icon]
                with icon_pack.open("rb") as packed:
                    packed.seek(offset)
                    return route.fulfill(content_type="image/webp", body=packed.read(size))
            if url.path == "/api/services/proxy":
                name, endpoint = q.get("service"), q.get("endpoint", "")
                if name in types and endpoint in types[name]["compact"]:
                    seen.add((name, endpoint))
                    return route.fulfill(json=types[name]["compact"][endpoint])
                if not args.upstream and name in types and endpoint in types[name].get("detail_proxy", {}):
                    seen.add((name, endpoint))
                    return route.fulfill(json=types[name]["detail_proxy"][endpoint])
                unknown.add((name, endpoint))
                return route.fulfill(status=404, json={"error": "Unspecified fixture"})
            if url.path == "/api/spdpage/netdata":
                name = q.get("service")
                endpoint = q.get("mode", "")
                if q.get("host"):
                    endpoint += "/" + q["host"]
                if q.get("chart"):
                    endpoint += "/" + q["chart"]
                if not args.upstream and endpoint in types.get(name, {}).get("netdata", {}):
                    seen.add((name, "netdata/" + endpoint))
                    return route.fulfill(json=types[name]["netdata"][endpoint])
                unknown.add((name, "netdata/" + endpoint))
                return route.fulfill(status=404, json={"error":"Unspecified fixture"})
            if url.path == "/api/spdpage/extended":
                name = q.get("service")
                if name in types and "extended" in types[name]:
                    seen.add((name, "extended"))
                    return route.fulfill(json=types[name]["extended"])
                unknown.add((name, "extended"))
                return route.fulfill(status=404, json={"error": "Unspecified fixture"})
            if url.path == "/api/spdpage/hosts":
                return route.fulfill(json={"hosts": []})
            if url.path == "/api/siteMonitor":
                return route.fulfill(json={"status": 200, "latency": 12})
            return route.continue_()

        try:
            # Browser navigations themselves wait for initial dev compilation.
            import socket
            for _ in range(120):
                if proc.poll() is not None:
                    raise RuntimeError("Server exited; see server.log")
                try:
                    with socket.create_connection(("127.0.0.1", port), timeout=1):
                        break
                except OSError:
                    time.sleep(1)
            with sync_playwright() as play:
                chromium = os.getenv("CHROMIUM")
                browser = play.chromium.launch(executable_path=chromium or None)
                for language in ("en", "pl"):
                    for mode, theme in (("dark", "nebula"), ("light", "glass")):
                        config_settings = yaml.safe_load((config / "settings.yaml").read_text())
                        config_settings.update(language=language, theme=mode)
                        write("settings.yaml", config_settings)
                        (config / "spdpage" / "appearance.json").write_text(json.dumps({"theme": theme, "status": "hide"}))
                        scene.update(language=language, mode=mode, theme=theme, settings=args.settings_widget, compactOnly=args.compact)
                        context = browser.new_context(viewport={"width": 390 if args.mobile_widget else 1440, "height": 844 if args.mobile_widget else 1000}, color_scheme=mode,
                                                      reduced_motion="reduce", locale="pl-PL" if language == "pl" else "en-GB",
                                                      timezone_id="UTC")
                        context.route("**/*", mock)
                        page = context.new_page()
                        page.clock.set_fixed_time(datetime(2027, 1, 1, 12, 0, tzinfo=timezone.utc))
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.goto(base + ("/scripts/widget-gallery-media-ui/index.html" if args.components else ""), timeout=180_000)
                        page.wait_for_selector("#services")
                        page.evaluate("document.fonts.ready")
                        # Capture native cards only after a real expected detail label appears.
                        for name, item in types.items():
                            card = page.locator("li.service", has=page.locator(".service-name", has_text=name)).first.locator(".service-card")
                            if args.upstream or args.compact:
                                # Compact calls must have completed; no extended section is expected.
                                card.locator(".service-block-value").first.wait_for(timeout=20_000) if item["type"] != "tautulli" else card.get_by_text("Demo feature", exact=True).wait_for(timeout=20_000)
                                if item["type"] != "tautulli": page.wait_for_function("(name) => [...document.querySelectorAll('li.service')].some((el) => el.dataset.name === name && [...el.querySelectorAll('.service-block-value')].some((value) => value.textContent.trim() !== '-'))", arg=name, timeout=20_000)
                                assert card.locator(".sp-extended").count() == 0
                            else:
                                heading = (["Available metrics", "Dostępne metryki"] if args.settings_widget else item["expected"])[language == "pl"]
                                card.locator(".sp-extended").get_by_text(heading, exact=False).first.wait_for(timeout=20_000)
                                if args.settings_widget:
                                    card.locator(".sp-netdata-category").first.wait_for(timeout=20_000)
                                    card.locator(".sp-netdata-metric-option").first.wait_for(timeout=20_000)
                                    assert card.locator('option[value="cpu"]').count() == 1
                            card.scroll_into_view_if_needed()
                            page.mouse.move(0, 0)
                            page.wait_for_timeout(300)
                            counter_checks = 0
                            row_checks = 0
                            if not args.upstream:
                                checks = card.evaluate("""card => [...card.querySelectorAll('[data-sp-counters] > .service-block')].map(block => {
                                  const value = block.querySelector('.service-block-value'), label = block.querySelector('.service-block-label');
                                  if (!value || !label) return null;
                                  const range = document.createRange();
                                  range.selectNodeContents(value);
                                  const lines = new Set([...range.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))).size;
                                  return {value:value.textContent, label:label.textContent, centered:getComputedStyle(value).textAlign==='center' && getComputedStyle(label).textAlign==='center',
                                    overflow:value.scrollWidth>value.clientWidth+1 || label.scrollWidth>label.clientWidth+1,
                                    broken:/^[+−-]?\\d[\\d.,\\s]*%?$/.test(value.textContent) && lines!==1};
                                }).filter(Boolean)""")
                                assert all(c["centered"] and not c["overflow"] and not c["broken"] for c in checks), (name, language, mode, checks)
                                counter_checks = len(checks)
                                row_layout = card.evaluate("""card => [...card.querySelectorAll('[data-extended-rows] > li')].map(row => {
                                  const bounds = row.getBoundingClientRect();
                                  const words = row.querySelector('.gaming-words');
                                  const detail = row.querySelector(':scope > small');
                                  const w = words?.getBoundingClientRect(), d = detail?.getBoundingClientRect();
                                  const name = words?.querySelector('b');
                                  return {name:name?.textContent, readable:!name || (name.clientWidth>8 && name.scrollWidth<=name.clientWidth+1),
                                    inside:!d || (d.right<=bounds.right+1 && d.left>=bounds.left-1 && detail.scrollWidth<=detail.clientWidth+1),
                                    separate:!w || !d || w.right<=d.left+1};
                                })""")
                                assert all(c["readable"] and c["inside"] and c["separate"] for c in row_layout), (name, language, mode, row_layout)
                                row_checks = len(row_layout)
                            png = card.screenshot(animations="disabled")
                            from io import BytesIO
                            output = out / f"{item['type']}-{language}-{mode}.webp"
                            im = Image.open(BytesIO(png)).convert("RGB")
                            im.save(output, quality=91, method=6)
                            assert im.width > 0 and im.height > 0
                            if args.settings_widget:
                                assert im.height > 400, "Editor content is not included in the capture frame"
                            assert all(bad not in card.inner_text() for bad in ("NaN", "undefined"))
                            summaries.append({"file": output.name, "size": list(im.size),
                                              "text": card.inner_text(), "theme": page.locator("html").get_attribute("class"), "counter_checks": counter_checks, "row_checks": row_checks})
                        context.close()
                browser.close()
            if unknown or errors:
                raise RuntimeError(f"Unspecified fixture routes: {unknown}; browser errors: {errors}")
            expected_routes = set((name, endpoint) for name, item in types.items() for endpoint in item["compact"]
                                  if not (name == "Grafana" and endpoint == "")
                                  and not (args.upstream and endpoint in item.get("upstream_unrequested", []))
                                  and not (not args.upstream and endpoint in item.get("spdpage_unrequested", [])))
            if not args.upstream and not args.compact:
                expected_routes |= {(name, "extended") for name, item in types.items() if "extended" in item}
                expected_routes |= {(name, endpoint) for name, item in types.items() for endpoint in item.get("detail_proxy", {})}
                expected_routes |= {(name, "netdata/" + endpoint) for name, item in types.items() for endpoint in item.get("netdata", {}) if not endpoint.startswith("catalog/")}
                if args.settings_widget:
                    expected_routes = {("Netdata", "netdata/catalog/@local")}
            missing = expected_routes - seen
            if missing:
                raise RuntimeError(f"Fixture was never requested: {missing}")
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()
            log.close()
            (out / "capture.json").write_text(json.dumps({"captures": summaries, "routes": sorted(seen),
                "unknown": sorted(unknown), "errors": errors, "fixture_clock": "2027-01-01T12:00:00Z", "mode": "components" if args.components else "full-dashboard", "upstream": args.upstream, "compact_only": args.compact, "batch": "media", "mobile_widget": args.mobile_widget, "widget": args.widget, "settings_widget": args.settings_widget, "source": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=server, text=True).strip()}, ensure_ascii=False, indent=2))
    print(f"Captured {len(summaries)} widget pictures in {out}")


if __name__ == "__main__":
    main()

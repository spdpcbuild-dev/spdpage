"""Render native SPDpage observed-metric components, and pinned Homepage compact components.

Run from SPDpage: python scripts/widget-gallery-metrics/capture.py --out docs/gallery-prep/2027-01-02-metrics/spdpage
For upstream: copy this script directory to the pinned Homepage checkout and set
--upstream --icon-root /path/to/spdpage/public/spdpage/icons. Requires Vite from
node_modules, Python Playwright, Pillow and Chromium. No live credentials or data.
"""
import argparse
from datetime import datetime, timedelta, timezone
from io import BytesIO
import json
import os
from pathlib import Path
import socket
import subprocess
import time
from urllib.parse import parse_qsl, urlparse

from PIL import Image
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--upstream", action="store_true")
parser.add_argument("--compact", action="store_true", help="Capture SPDpage compact layout only")
parser.add_argument("--icon-root", type=Path)
parser.add_argument("--port", type=int, default=3998)
parser.add_argument("--widget")
parser.add_argument("--fixtures", type=Path, help="Alternative audited fixture catalogue")
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
assets = args.icon_root or root / "public/spdpage/icons"
icon_index = json.loads((assets / "index.json").read_text())
icon_pack = assets / "pack.bin"
widgets = json.loads((args.fixtures or Path(__file__).parent / "fixtures.json").read_text())
if args.upstream:
    for item in widgets:
        if "upstreamSteps" in item:
            item["steps"] = item["upstreamSteps"]
if args.widget:
    widgets = [w for w in widgets if w["type"] == args.widget]
assert widgets
out = args.out.resolve()
out.mkdir(parents=True, exist_ok=True)
vite = next(root.glob("node_modules/.pnpm/vite@*/node_modules/vite/bin/vite.js"))
port = args.port
base = f"http://127.0.0.1:{port}"
scene = {}
seen = set()
unknown = []
errors = []
captures = []
clock = datetime(2027, 1, 2, 8, 0, tzinfo=timezone.utc)
by_name = {w["name"]: w for w in widgets}

def route_request(route):
    parsed = urlparse(route.request.url)
    if parsed.netloc != f"127.0.0.1:{port}":
        return route.abort()
    if parsed.path == "/gallery-fixture":
        return route.fulfill(json={"widgets": widgets, **scene})
    if parsed.path.startswith("/gallery-icon/"):
        name = parsed.path.rsplit("/", 1)[-1].removesuffix(".webp")
        offset, size, _ = icon_index[name]
        with icon_pack.open("rb") as packed:
            packed.seek(offset)
            return route.fulfill(content_type="image/webp", body=packed.read(size))
    if parsed.path in ("/api/docker/statuses", "/api/docker/stats"):
        fixture = by_name.get("Docker")
        step = scene["step"]
        endpoint = parsed.path.removeprefix("/api/")
        if fixture is not None and endpoint in fixture["steps"][step] and route.request.method == "GET":
            seen.add((scene["language"], scene["mode"], step, "Docker", endpoint))
            return route.fulfill(json=fixture["steps"][step][endpoint])
        unknown.append((parsed.path, step))
        return route.fulfill(status=404, json={"error":"Unknown Docker fixture endpoint"})
    if parsed.path == "/api/services/proxy":
        query = dict(parse_qsl(parsed.query))
        name, endpoint = query.get("service"), query.get("endpoint", "")
        fixture = by_name.get(name)
        step = scene["step"]
        method = "POST" if fixture and fixture["type"] == "unmanic" and endpoint == "pending" else "GET"
        if fixture is not None and endpoint in fixture["steps"][step] and (fixture["type"] != "unmanic" or route.request.method == method):
            seen.add((scene["language"], scene["mode"], step, name, endpoint))
            return route.fulfill(json=fixture["steps"][step][endpoint])
        unknown.append((name, endpoint, step))
        return route.fulfill(status=404, json={"error":"Unknown fixture endpoint"})
    if parsed.path.startswith("/api/"):
        unknown.append(parsed.path)
        return route.fulfill(status=404, json={"error":"Unknown fixture endpoint"})
    return route.continue_()

with (out / "server.log").open("w") as log:
    server = subprocess.Popen(
        ["node", str(vite), "--config", str(Path(__file__).parent / "vite.config.mjs"),
         "--host", "127.0.0.1", "--port", str(port), "--strictPort"],
        cwd=root, stdout=log, stderr=subprocess.STDOUT,
    )
    try:
        for i in range(120):
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=1):
                    break
            except OSError:
                if server.poll() is not None:
                    raise RuntimeError("Vite exited; see server.log")
                time.sleep(1)
        else:
            raise RuntimeError("Vite not reachable")
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
            for language in ("en", "pl"):
                for mode, theme in (("dark", "nebula"), ("light", "glass")):
                    scene.update(language=language, mode=mode, theme=theme, step=2 if args.upstream or args.compact else 0, compactOnly=args.compact)
                    context = browser.new_context(viewport={"width":1440,"height":1200}, color_scheme=mode,
                                                  reduced_motion="reduce", locale="pl-PL" if language=="pl" else "en-GB",
                                                  timezone_id="UTC")
                    context.route("**/*", route_request)
                    page = context.new_page()
                    page.clock.set_fixed_time(clock)
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.goto(base + ("/scripts/widget-gallery-metrics/upstream.html" if args.upstream else "/scripts/widget-gallery-metrics/index.html"), timeout=180000)
                    page.wait_for_selector("#services")
                    page.evaluate("document.fonts.ready")
                    if not args.upstream and not args.compact:
                        total_charts = sum(len(w["options"]["metricHistory"].split(",")) for w in widgets)
                        def wait_points(count):
                            try:
                                page.wait_for_function(
                                    """([charts, count]) => {
                                      const all = [...document.querySelectorAll('[data-metric-history]')];
                                      return all.length === charts && all.every(el => el.querySelectorAll('circle').length === count);
                                    }""", arg=[total_charts,count], timeout=30000)
                            except Exception:
                                print("Chart observation mismatch", count, page.evaluate("""() => [...document.querySelectorAll('li.service[data-type]')].map(card => ({type:card.dataset.type, charts:[...card.querySelectorAll('[data-metric-history]')].map(el=>({id:el.dataset.metricHistory, points:el.querySelectorAll('circle').length}))}))"""), flush=True)
                                raise
                        wait_points(1)
                        for step in (1, 2):
                            scene["step"] = step
                            page.clock.set_fixed_time(clock + timedelta(seconds=30*step))
                            page.evaluate("window.advanceGallery()")
                            wait_points(step+1)
                    for w in widgets:
                        card = page.locator(f'li.service[data-type="{w["type"]}"] .service-card')
                        if args.upstream or args.compact:
                            card.locator(".service-block-value").first.wait_for()
                            page.wait_for_function("""(type) => [...document.querySelectorAll('li.service[data-type]')].some(el => el.dataset.type===type && [...el.querySelectorAll('.service-block-value')].some(x => x.textContent.trim()!=='-'))""",arg=w["type"])
                            assert card.locator("[data-metric-history]").count()==0
                        else:
                            title="Historia obserwowanych parametrów" if language=="pl" else "Observed metric history"
                            assert card.get_by_text(title,exact=True).count()==1
                            if w["options"].get("knowledgeDetails"):
                                detail = "Szczegóły zbiorcze" if language=="pl" else "Aggregate details"
                                assert card.get_by_text(detail,exact=True).count()==1
                        card.scroll_into_view_if_needed()
                        page.mouse.move(0,0)
                        page.wait_for_timeout(100)
                        counter_checks = 0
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
                            assert all(c["centered"] and not c["overflow"] and not c["broken"] for c in checks), (w["type"], language, mode, checks)
                            counter_checks = len(checks)
                        content=card.inner_text()
                        assert "NaN" not in content and "undefined" not in content
                        name=f'{w["type"]}-{language}-{mode}.webp'
                        im=Image.open(BytesIO(card.screenshot(animations="disabled"))).convert("RGB")
                        im.save(out/name,quality=91,method=6)
                        captures.append({"file":name,"size":list(im.size),"text":content,"chart_points":card.locator("[data-metric-history] circle").count(),"counter_checks":counter_checks})
                    context.close()
            browser.close()
        expected={(l,m,step,w["name"],endpoint) for l in ("en","pl") for m in ("dark","light") for step in ([2] if args.upstream or args.compact else [0,1,2]) for w in widgets for endpoint in w["steps"][step] if not (w["type"] == "unmanic" and endpoint == "pending" and step != (2 if args.upstream or args.compact else 0))}
        assert not unknown and not errors,(unknown,errors)
        assert not expected-seen,expected-seen
    finally:
        server.terminate()
        try:
            server.wait(timeout=10)
        except subprocess.TimeoutExpired:
            server.kill()
        (out/"capture.json").write_text(json.dumps({
            "captures":captures,"routes":sorted(seen),"unknown":unknown,"errors":errors,
            "fixture_clock":clock.isoformat(),"steps_seconds":[0,30,60],"upstream":args.upstream, "compact":args.compact,
            "catalogue": (args.fixtures.name if args.fixtures else "fixtures.json"),
            "source":subprocess.check_output(["git","rev-parse","HEAD"], cwd=root,text=True).strip(),
        },ensure_ascii=False,indent=2)+"\n")
print(f"Captured {len(captures)} native widget cards in {out}")

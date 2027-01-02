"""Actual SPDpage browser widget gallery, using fixture responses at UI API boundary.

Run against a built standalone folder (same layout as scripts/screenshots.py), or
pass --dev and the source directory to launch Next's development server.
No network/service credentials are used; non-local browser traffic is aborted.
Requires Playwright, Pillow and PyYAML. Chromium path may be set via CHROMIUM.
"""
import argparse
from datetime import datetime, timedelta, timezone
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
parser.add_argument("--batch", choices=("1", "2", "3", "4", "5", "6", "7", "8"), default="1", help="Preserve the original gallery; opt into batches 2–8")
selection = parser.add_mutually_exclusive_group()
selection.add_argument("--widget", help="Capture a single widget at desktop viewport")
selection.add_argument("--mobile-widget", help="Capture a single widget at 390px viewport")
selection.add_argument("--settings-widget", choices=("netdata",), help="Capture a real Netdata configuration editor in batch 4")
parser.add_argument("--peanut-series", action="store_true", help="Capture actual PeaNUT fixture observations over three timed reads")
parser.add_argument("--compact", action="store_true", help="Capture native SPDpage standard/compact cards only")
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
G = 10**9
A = "2026-12-31T22:00:00Z"
B = "2027-01-01T22:00:00Z"
C = "2027-01-01T08:00:00Z"
D = "2027-01-01T09:00:00Z"


def metrics(**values):
    return [{"id": name, "key": name, "value": value} for name, value in values.items()]


def field(label, value, unit="number"):
    return {"label": label, "value": value, "unit": unit}


def scalar(label, value):
    return {"id": label, "kind": label, "fields": [field(label, value)]}


def row(id, **kwargs):
    return {"id": id, **kwargs}


# Each response below matches the normalized reader contract, not an arbitrary
# frontend drawing. Existing compact proxy responses are also fixture-backed.
types = {
    "Backrest": {
        "type": "backrest", "icon": "backrest", "options": {"showCount": 3},
        "compact": {"summary": {"numPlans": 3, "numSuccessLatest": 2, "numFailureLatest": 1,
                                 "numSuccess30Days": 87, "numFailure30Days": 3, "bytesAdded30Days": 40*G}},
        "extended": {"jobs": [row(1, name="Documents", state="success", last=A, next=B, added=3*G),
                              row(2, name="Archive", state="error", last=A),
                              row(3, name="Photos", state="success", last=A, next=B, added=11*G)],
                     "stores": [row(1, name="Repository 1", snapshots=87, protected=432*G, countScope="period30")],
                     "history": [row(1, name="Documents", state="success", last=A, duration=124_000)]},
        "expected": ["Backup jobs", "Zadania kopii"],
    },
    "Duplicati": {
        "type": "duplicati", "icon": "duplicati", "options": {"showCount": 3},
        "compact": {"": {"jobs": 3, "stored": 120*G, "lastBackup": A, "nextRun": B,
                          "running": 1, "warnings": 1, "errors": 0}},
        "extended": {"jobs": [row(1, name="Documents", last=A, next=B, state="running", stored=28*G),
                              row(2, name="Archive", warning=1, error=0, countScope="notifications", stored=92*G),
                              row(3, name="Photos", warning=0, error=0, countScope="notifications", last=A)]},
        "expected": ["Backup jobs", "Zadania kopii"],
    },
    "Pi-hole": {
        "type": "pihole", "icon": "pi-hole", "options": {"version": 6, "networkRowCount": 3},
        "compact": {"": {"dns_queries_today": 18214, "ads_blocked_today": 3824,
                          "ads_percentage_today": 20.99, "domains_being_blocked": 114725}},
        "extended": {"sections": {
            "networkDnsSummary": metrics(networkTotalQueries=18214, networkBlocked=3824,
                                          networkCached=2710, networkForwarded=11680, networkClientCount=12),
            "networkDnsTypes": [row("A", name="A", value=11420), row("AAAA", name="AAAA", value=6284),
                                row("PTR", name="PTR", value=510)],
            "networkDnsHistory": [row(1, date=C, value=840, other=184), row(2, date=D, value=920, other=200)],
        }},
        "expected": ["DNS summary", "Podsumowanie DNS"],
    },
    "Technitium": {
        "type": "technitium", "icon": "technitium", "options": {"range": "LastDay", "networkRowCount": 3},
        "compact": {"stats": {"totalQueries": 30410, "totalNoError": 29200, "totalServerFailure": 3,
                               "totalNxDomain": 1207, "totalRefused": 0, "totalAuthoritative": 891,
                               "totalRecursive": 29519, "totalCached": 10230,
                               "totalBlocked": 0, "totalDropped": 0, "totalClients": 18}},
        "extended": {"sections": {
            "networkDnsSummary": metrics(networkTotalQueries=30410, networkNoError=29200,
                                          networkServerFailure=3, networkNxDomain=1207,
                                          networkCached=10230, networkBlocked=0, networkClientCount=18),
            "networkDnsHistory": [row(1, date=C, value=840, other=0), row(2, date=D, value=920, other=0)],
        }},
        "expected": ["DNS summary", "Podsumowanie DNS"],
    },
    "Traefik": {
        "type": "traefik", "icon": "traefik", "options": {"networkRowCount": 3},
        "compact": {"overview": {"http": {"routers": {"total": 12}, "services": {"total": 8},
                                           "middlewares": {"total": 4}}}},
        "extended": {"sections": {
            "networkProxyOverview": [row("r", key="network_routers", prefix="HTTP", value=12),
                                     row("s", key="network_services", prefix="HTTP", value=8)],
            "networkProxyHosts": [row("0", name=None, status="disabled", tls=False, note="docker"),
                                  row("1", name=None, status="enabled", tls=True, note="docker")],
            "networkProxyServices": [row("0", name=None, status="enabled", note="docker")],
        }},
        "expected": ["Proxy counters by protocol", "Liczniki proxy według protokołu"],
    },
    "Nginx Proxy Manager": {
        "type": "npm", "icon": "nginx-proxy-manager", "options": {"networkRowCount": 3},
        "compact": {"hosts": [{"enabled": True}]*8 + [{"enabled": False}]},
        "extended": {"sections": {
            "networkProxyHosts": [row("0", name=None, status="enabled", online=True, tls=True),
                                  row("1", name=None, status="disabled", online=False, tls=False)],
            "networkCertificates": [row("0", name=None, expires="2027-02-01T00:00:00Z"),
                                    row("1", name=None, expires="2027-03-04T00:00:00Z")],
        }},
        "expected": ["Proxy hosts", "Hosty proxy"],
    },
    "NetBird": {
        "type": "netbird", "icon": "netbird", "options": {"networkRowCount": 3},
        "compact": {"peers": [{"connected": True}, {"connected": True}, {"connected": False, "login_expired": True}],
                    "users": [{"is_service_user": False}, {"is_service_user": False}]},
        "extended": {"sections": {
            "networkDeviceSummary": metrics(networkDevices=3, networkOnline=2, networkOffline=1, networkUnknown=0),
            "networkDeviceList": [row("0", name=None, online=True, date=C, note="Linux · 0.14.0"),
                                  row("1", name=None, online=False, expired=True, date=D, note="Windows · 0.14.0")],
        }},
        "expected": ["Device summary", "Podsumowanie urządzeń"],
    },
    "Grafana": {
        "type": "grafana", "icon": "grafana", "options": {"version": 2, "alerts": "grafana",
                    "opsDetails": "counts,alertStates,alertList,status,dates", "opsLimit": 3},
        "compact": {"stats": {"dashboards": 12, "datasources": 4, "alerts": 8},
                    "grafana": [{"status": {"state": "active"}}], "": []},
        "extended": {"sections": [
            {"id": "counts", "rows": [scalar("dashboards", 12), scalar("datasources", 4), scalar("alerts", 8)]},
            {"id": "alertStates", "rows": [scalar("active", 1), scalar("suppressed", 2)]},
            {"id": "alertList", "rows": [row(0, kind="alert", status="active", fields=[field("started", C, "date")]),
                                         row(1, kind="alert", status="suppressed", fields=[])]},
        ]},
        "expected": ["Inventory counts", "Liczniki zasobów"],
    },
}

# Existing catalog flags for compact keys and genuine dashboard cards.
groups = {"Backup": ["Backrest", "Duplicati"], "DNS": ["Pi-hole", "Technitium"],
          "Network": ["Traefik", "Nginx Proxy Manager"], "Monitoring": ["NetBird", "Grafana"]}


if args.batch == "2":
    from widget_gallery_batch2 import TYPES, GROUPS

    types, groups = TYPES, GROUPS

if args.batch == "3":
    from widget_gallery_batch3 import TYPES, GROUPS

    types, groups = TYPES, GROUPS

if args.batch == "4":
    from widget_gallery_batch4 import TYPES, GROUPS

    types, groups = TYPES, GROUPS

if args.batch == "5":
    from widget_gallery_batch5 import TYPES, GROUPS

    types, groups = TYPES, GROUPS

if args.batch == "6":
    from widget_gallery_batch6 import TYPES, GROUPS

    types, groups = TYPES, GROUPS

if args.batch == "7":
    from widget_gallery_batch7 import TYPES, GROUPS

    types, groups = TYPES, GROUPS

if args.batch == "8":
    from widget_gallery_batch8 import TYPES, GROUPS

    types, groups = TYPES, GROUPS

if args.upstream:
    # The pinned Homepage has no HBM service widget; do not synthesize a counterpart.
    types = {name: {**item, "compact": item.get("upstream_compact", item["compact"])} for name, item in types.items() if item.get("upstream", True)}

if args.peanut_series and (not args.components or args.upstream or args.compact or args.batch != "3" or args.widget != "peanut"):
    parser.error("--peanut-series requires --components --batch 3 --widget peanut")
if args.settings_widget and (not args.components or args.upstream or args.compact or args.batch != "4"):
    parser.error("--settings-widget requires --components --batch 4 and SPDpage")
if args.peanut_series:
    types["PeaNUT"]["options"]["peanutCharts"] = "ups.load,input.voltage,output.voltage,ups.realpower"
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
    series_seen = set()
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
            cmd = ["node", str(vite), "--config", "scripts/widget-gallery-ui/vite.config.mjs", "--host", "127.0.0.1", "--port", str(port), "--strictPort"]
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
                    if args.peanut_series and name == "PeaNUT" and endpoint == "devices":
                        payload = dict(types[name]["compact"][endpoint])
                        step = scene["peanut_step"]
                        payload.update({"ups.load": [24, 27, 21][step], "ups.realpower": [145, 161, 130][step],
                                        "input.voltage": [231.2, 230.8, 231.7][step], "output.voltage": [230.1, 229.8, 230.2][step]})
                        series_seen.add((scene["language"], scene["mode"], step))
                        return route.fulfill(json=payload)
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
                    if q.get("image"):
                        if types[name].get("fixture_image") and q["image"] == "demo-photo.jpg":
                            seen.add((name, "image/demo-photo.jpg"))
                            return route.fulfill(content_type="image/jpeg", body=(server / "docs/assets/blossom_valley.jpg").read_bytes())
                        unknown.add((name, "image/" + q["image"]))
                        return route.fulfill(status=404, json={"error":"Unspecified fixture image"})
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
                        scene.update(language=language, mode=mode, theme=theme, settings=args.settings_widget, peanut_series=args.peanut_series, peanut_step=0, compact=args.compact)
                        context = browser.new_context(viewport={"width": 390 if args.mobile_widget else 1440, "height": 844 if args.mobile_widget else 1000}, color_scheme=mode,
                                                      reduced_motion="reduce", locale="pl-PL" if language == "pl" else "en-GB",
                                                      timezone_id="UTC")
                        context.route("**/*", mock)
                        page = context.new_page()
                        fixture_time = datetime(2027, 1, 1, 12, 0, tzinfo=timezone.utc)
                        page.clock.set_fixed_time(fixture_time)
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.goto(base + ("/scripts/widget-gallery-ui/index.html" if args.components else ""), timeout=180_000)
                        page.wait_for_selector("#services")
                        page.evaluate("document.fonts.ready")
                        if args.peanut_series:
                            def wait_points(count):
                                page.wait_for_function(
                                    """(count) => {
                                      const charts = [...document.querySelectorAll('.sp-peanut-chart')];
                                      return charts.length === 4 && charts.every(chart => chart.querySelectorAll('circle').length === count);
                                    }""", arg=count, timeout=30000)
                            wait_points(1)
                            for step in (1, 2):
                                scene["peanut_step"] = step
                                page.clock.set_fixed_time(fixture_time + timedelta(seconds=2*step))
                                page.evaluate("window.advanceGallery()")
                                wait_points(step + 1)
                        # Capture native cards only after a real expected detail label appears.
                        for name, item in types.items():
                            card = page.locator("li.service", has=page.locator(".service-name", has_text=name)).first.locator(".service-card")
                            if args.upstream or args.compact:
                                # Compact calls must have completed; no extended section is expected.
                                if item.get("compact_expected"):
                                    card.get_by_text(item["compact_expected"][language == "pl"], exact=True).first.wait_for(timeout=20_000)
                                else:
                                    card.locator(".service-block-value").first.wait_for(timeout=20_000)
                                    page.wait_for_function("(name) => [...document.querySelectorAll('li.service')].some((el) => el.dataset.name === name && [...el.querySelectorAll('.service-block-value')].some((value) => value.textContent.trim() !== '-'))", arg=name, timeout=20_000)
                                assert card.locator(".sp-extended").count() == 0
                                assert card.locator("[data-quote-details]").count() == 0
                            else:
                                heading = (["Available metrics", "Dostępne metryki"] if args.settings_widget else item["expected"])[language == "pl"]
                                if item.get("inline_detail"):
                                    detail = card.locator(f'[data-quote-details][aria-label="{heading}"]')
                                    detail.first.wait_for(timeout=20_000)
                                    assert detail.locator("[data-quote-field]").count() == len(item["options"]["quoteDetails"].split(","))
                                else:
                                    card.locator(".sp-extended").get_by_text(heading, exact=False).first.wait_for(timeout=20_000)
                                if args.settings_widget:
                                    card.locator(".sp-netdata-category").first.wait_for(timeout=20_000)
                                    card.locator(".sp-netdata-metric-option").first.wait_for(timeout=20_000)
                                    assert card.locator('option[value="cpu"]').count() == 1
                                    assert card.get_by_text("Additional Netdata agents" if language == "en" else "Dodatkowe agenty Netdata").count() == 0
                                    assert card.get_by_text("Browse host catalog" if language == "en" else "Przeglądaj katalog hosta").count() == 0
                            if not args.upstream and not args.compact and item["type"] == "glances":
                                card.get_by_text(item["compact_expected"][language == "pl"], exact=True).first.wait_for(timeout=20_000)
                                placement = card.evaluate("""card => {
                                  const compact = card.querySelector('.sp-glances-container');
                                  const detail = card.querySelector('.sp-extended');
                                  const bottom = detail.getBoundingClientRect().top;
                                  return [...compact.children].filter(el => el.classList.contains('z-20')).every(el => el.getBoundingClientRect().bottom <= bottom+1);
                                }""")
                                assert placement, "Glances compact reading overlaps extended details"
                            if not args.upstream and not args.compact and not args.settings_widget and item["type"] == "netdata":
                                assert card.get_by_role("tab").count() == 0
                                assert card.locator(".sp-netdata-chart").count() == 3
                            card.scroll_into_view_if_needed()
                            if not args.upstream and not args.compact and item.get("fixture_image"):
                                image = card.locator('.sp-photos img').first
                                image.wait_for(state="visible", timeout=20_000)
                                image.scroll_into_view_if_needed()
                                page.wait_for_function('(name) => [...document.querySelectorAll("li.service")].some((el) => el.dataset.name === name && [...el.querySelectorAll(".sp-photos img")].some(img => img.complete && img.naturalWidth > 0))', arg=name, timeout=20_000)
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
            if args.peanut_series:
                expected_series = {(l, m, step) for l in ("en", "pl") for m in ("dark", "light") for step in (0, 1, 2)}
                assert expected_series == series_seen, expected_series - series_seen
            if unknown or errors:
                raise RuntimeError(f"Unspecified fixture routes: {unknown}; browser errors: {errors}")
            expected_routes = set((name, endpoint) for name, item in types.items() for endpoint in item["compact"]
                                  if not (name == "Grafana" and endpoint == "")
                                  and not (args.upstream and endpoint in item.get("upstream_unrequested", []))
                                  and not (not args.upstream and endpoint in (item.get("compact_unrequested", item.get("spdpage_unrequested", [])) if args.compact else item.get("spdpage_unrequested", []))))
            if args.compact:
                expected_routes |= {(name, "netdata/summary") for name, item in types.items() if "netdata" in item}
            if not args.upstream and not args.compact:
                expected_routes |= {(name, "extended") for name, item in types.items() if "extended" in item}
                expected_routes |= {(name, "image/demo-photo.jpg") for name, item in types.items() if item.get("fixture_image")}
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
                "unknown": sorted(unknown), "errors": errors, "fixture_clock": "2027-01-01T12:00:00Z", "mode": "components" if args.components else "full-dashboard", "upstream": args.upstream, "compact": args.compact, "batch": args.batch, "mobile_widget": args.mobile_widget, "widget": args.widget, "settings_widget": args.settings_widget, "peanut_series": args.peanut_series, "peanut_steps": sorted(series_seen), "source": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=server, text=True).strip()}, ensure_ascii=False, indent=2))
    print(f"Captured {len(summaries)} widget pictures in {out}")


if __name__ == "__main__":
    main()

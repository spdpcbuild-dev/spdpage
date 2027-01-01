"""Pictures for docs/screenshots.md, taken from a demo with made-up machines, services and numbers.

Build first (`pnpm build`), copy `.next/static` and `public` into `.next/standalone` as the Dockerfile does,
then: python3 scripts/screenshots.py <folder with server.js>. Needs playwright, Pillow and PyYAML.
"""

import datetime as D
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
from pathlib import Path

import yaml
from PIL import Image
from playwright.sync_api import sync_playwright

server = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent.parent / "docs" / "screenshots"
config = Path(tempfile.mkdtemp())
(config / "spdpage").mkdir()
port = "3998"
page_url = f"http://localhost:{port}/"
password = "demo-password"
GB, GIB, TB = 10**9, 2**30, 10**12

services = {
    "Infrastructure": [
        ("AdGuard Home", "adguard-home", "DNS and ad blocking", "adguard"),
        ("Portainer", "portainer", "Containers", "portainer"),
        ("Uptime Kuma", "uptime-kuma", "Service status", "uptimekuma"),
        ("Proxmox", "proxmox", "Virtual machines", "proxmox"),
    ],
    "Media": [
        ("Plex", "plex", "Films and series", "plex"),
        ("Sonarr", "sonarr", "Series", "sonarr"),
        ("Radarr", "radarr", "Films", "radarr"),
        ("qBittorrent", "qbittorrent", "Downloads", "qbittorrent"),
    ],
    "Home": [
        ("Immich", "immich", "Photos", "immich"),
        ("Home Assistant", "home-assistant", "Automation", "homeassistant"),
        ("Speedtest", "speedtest-tracker", "Connection", "speedtest"),
        ("Nextcloud", "nextcloud", "Files", None),
        ("Vaultwarden", "vaultwarden", "Passwords", None),
        ("Paperless-ngx", "paperless-ngx", "Documents", None),
    ],
}
extra = {"adguard": {"username": "demo", "password": "demo"}, "portainer": {"env": 1, "key": "demo"},
         "uptimekuma": {"slug": "home"}, "proxmox": {"username": "demo", "password": "demo"},
         "immich": {"key": "demo", "version": 2}, "speedtest": {"version": 2}}


def service(name, icon, description, widget):
    host = f"http://{icon}.example.lan"
    entry = {"icon": f"{icon}.png", "href": host, "description": description}
    if widget:
        entry["siteMonitor"] = host
        entry["widget"] = {"type": widget, "url": host, **extra.get(widget, {"key": "demo"})}
    return {name: entry}


calendar = {"Releases": {"icon": "google-calendar.png", "widget": {"type": "calendar", "showTime": True, "integrations": [
    {"type": "sonarr", "service_group": "Media", "service_name": "Sonarr"},
    {"type": "radarr", "service_group": "Media", "service_name": "Radarr"}]}}}
bookmarks = {
    "News": [("Hacker News", "hacker-news", "https://news.ycombinator.com"), ("Reddit", "reddit", "https://reddit.com")],
    "Development": [("GitHub", "github", "https://github.com"), ("GitLab", "gitlab", "https://gitlab.com"),
                    ("Docker Hub", "docker", "https://hub.docker.com")],
    "Streaming": [("YouTube", "youtube", "https://youtube.com"), ("Twitch", "twitch", "https://twitch.tv"),
                  ("Spotify", "spotify", "https://open.spotify.com")],
}
hosts_file = [
    {"Main server": {"type": "local", "disks": [
        {"path": "/", "name": "System"}, {"path": "/mnt/apps", "name": "Containers"},
        *[{"path": f"/mnt/{name}", "group": "Storage"} for name in ("films", "series", "photos")]]}},
    {"Mini PC": {"type": "beszel", "url": "http://192.0.2.10:8090", "username": "demo@example.com", "password": "demo",
                 "system": "minipc", "disks": [{"path": "/", "name": "System"}, {"path": "Backup", "group": "USB disks"},
                                                {"path": "Archive", "group": "USB disks"}]}},
    {"Raspberry Pi": {"type": "glances", "url": "http://192.0.2.11:61208", "folded": True}},
    {"Old laptop": {"type": "beszel", "url": "http://192.0.2.10:8090", "username": "demo@example.com",
                    "password": "demo", "folded": True}},
]


def write(name, data):
    (config / name).write_text(yaml.safe_dump(data, allow_unicode=True, sort_keys=False))


write("services.yaml", [{group: [service(*item) for item in items]} for group, items in services.items()]
      + [{"Calendar": [calendar]}])
write("bookmarks.yaml", [{group: [{name: [{"icon": f"{icon}.png", "href": href}]} for name, icon, href in items]}
                         for group, items in bookmarks.items()])
write("widgets.yaml", [
    {"search": {"provider": "duckduckgo", "target": "_blank"}},
    {"datetime": {"format": {"dateStyle": "long", "timeStyle": "short"}, "text_size": "xl"}},
    {"openmeteo": {"label": "Oslo", "latitude": 59.91, "longitude": 10.75, "units": "metric", "cache": 5}}])
write("hosts.yaml", hosts_file)


def disk(path, used, total, name=None, group=None):
    return {"path": path, "name": name or path.split("/")[-1] or "/", "group": group, "used": used, "total": total}


def host(index, name, cpu, load, used, total, temperature, days, disks, **more):
    return {"id": index, "name": name, "online": True, "folded": False, "warnTemperature": 90, "warnDisk": 85, "cpu": cpu,
            "load": load, "memoryUsed": used * GIB, "memoryTotal": total * GIB, "temperature": temperature,
            "uptime": days * 86400 + 18000, "disks": disks, **more}


hosts = [
    host(0, "Main server", 23, 0.84, 11.2, 31.2, 54, 42, [
        disk("/", 118 * GB, 500 * GB, "System"), disk("/mnt/apps", 412 * GB, TB, "Containers"),
        disk("/mnt/films", 7.4 * TB, 8 * TB, group="Storage"), disk("/mnt/series", 9.1 * TB, 16 * TB, group="Storage"),
        disk("/mnt/photos", 1.3 * TB, 4 * TB, group="Storage")]),
    host(1, "Mini PC", 61, 2.31, 5.1, 15.5, 67, 12, [
        disk("/", 38 * GB, 256 * GB, "System"), disk("Backup", 640 * GB, TB, group="USB disks"),
        disk("Archive", 1.2 * TB, 2 * TB, group="USB disks")]),
    host(2, "Raspberry Pi", 9, 0.12, 1.4, 7.8, 48, 88, [disk("/", 21 * GB, 128 * GB)], folded=True),
    {"id": 3, "name": "Old laptop", "online": False, "reason": "down", "folded": True, "disks": [],
     "warnTemperature": 90, "warnDisk": 85},
]

today = D.datetime.now().replace(hour=20, minute=0, second=0, microsecond=0)
day = lambda offset: (today + D.timedelta(days=offset)).isoformat()
episodes = [(0, "Northbound Lights", 2, 5), (1, "The Quiet Orbit", 1, 3), (3, "Harbour Nine", 4, 1),
            (5, "Northbound Lights", 2, 6), (8, "The Quiet Orbit", 1, 4), (12, "Glass Valley", 3, 8)]
films = [(2, "A Map of Rain"), (6, "Second Sunrise"), (14, "The Paper Comet")]
answers = {
    ("AdGuard Home", "stats"): {"num_dns_queries": 184213, "num_blocked_filtering": 27451, "num_replaced_safebrowsing": 12,
                                "num_replaced_safesearch": 0, "num_replaced_parental": 0, "avg_processing_time": 0.0042},
    ("Portainer", "docker/containers"): [{"State": "running"}] * 34 + [{"State": "exited"}] * 2,
    ("Uptime Kuma", "status_page"): {"incident": None},
    ("Uptime Kuma", "heartbeat"): {"heartbeatList": {str(i): [{"status": 1 if i else 0}] for i in range(28)},
                                   "uptimeList": {"a": 0.998}},
    ("Proxmox", "cluster/resources"): {"data": [
        *[{"type": "qemu", "template": 0, "status": "running" if i else "stopped", "node": "a"} for i in range(5)],
        *[{"type": "lxc", "template": 0, "status": "running", "node": "a"} for _ in range(9)],
        {"type": "node", "status": "online", "node": "a", "maxmem": 64, "mem": 39, "maxcpu": 16, "cpu": 0.18}]},
    ("Plex", "unified"): {"streams": 2, "albums": 318, "movies": 742, "tv": 96},
    ("Sonarr", "wanted/missing"): {"totalRecords": 7}, ("Sonarr", "queue"): {"totalRecords": 2},
    ("Sonarr", "series"): [{"id": i, "title": "Demo"} for i in range(96)], ("Sonarr", "queue/details"): [],
    ("Sonarr", "calendar"): [{"title": t, "series": {"title": t}, "seasonNumber": s, "episodeNumber": n,
                               "airDateUtc": day(o), "hasFile": o == 0} for o, t, s, n in episodes],
    ("Radarr", "movie"): {"wanted": 12, "missing": 4, "have": 742, "all": []},
    ("Radarr", "queue/status"): {"totalCount": 1}, ("Radarr", "queue/details"): [],
    ("Radarr", "calendar"): [{"title": t, "digitalRelease": day(o), "hasFile": False} for o, t in films],
    ("qBittorrent", "torrents"): [{"dlspeed": 5.2e6, "upspeed": 1e5, "progress": 0.4, "state": "downloading"}] * 3
    + [{"dlspeed": 0, "upspeed": 2e5, "progress": 1, "state": "uploading"}] * 18,
    ("Immich", "version_v2"): {"major": 2, "minor": 0},
    ("Immich", "statistics_v2"): {"usageByUser": [{}] * 4, "photos": 48210, "videos": 3127, "usage": 412 * GIB},
    ("Home Assistant", ""): [{"label": "Living room", "value": "21.4 °C"}, {"label": "Lights on", "value": "3 / 18"},
                             {"label": "Energy today", "value": "6.2 kWh"}],
    ("Speedtest", "latestv2"): {"data": {"download": 117e6, "upload": 39e6, "ping": 8}},
}
towns = [("Oslo", "Oslo, Norway", "59.9127", "10.7461", "Europe/Oslo"),
         ("Oslo", "Minnesota, United States", "48.1950", "-97.1317", "America/Chicago")]
unknown = set()


def icon(route):
    """The original look takes its icons from a CDN; the demo has the same ones in the image."""
    name = route.request.url.split("?")[0].split("/")[-1].rsplit(".", 1)[0]
    answer = route.fetch(url=f"{page_url}api/spdpage/icon/{name}.webp")
    return route.fulfill(response=answer)


def mock(route):
    url = urllib.parse.urlparse(route.request.url)
    query = {key: values[0] for key, values in urllib.parse.parse_qs(url.query).items()}
    if url.path == "/api/services/proxy":
        key = (query.get("service"), query.get("endpoint", ""))
        if key not in answers:
            unknown.add(key)
        return route.fulfill(json=answers.get(key, {}))
    if url.path == "/api/spdpage/hosts":
        return route.fulfill(json={"hosts": hosts})
    if url.path == "/api/siteMonitor":
        return route.fulfill(json={"status": 200, "latency": 12 + len(query["serviceName"])})
    if url.path == "/api/spdpage/places":
        names = ("name", "region", "latitude", "longitude", "timezone")
        return route.fulfill(json={"places": [dict(zip(names, town)) for town in towns]})
    if url.path == "/api/widgets/openmeteo":
        date = D.date.today().isoformat()
        return route.fulfill(json={"current_weather": {"temperature": -2.4, "weathercode": 2, "time": f"{date}T12:00"},
                                   "daily": {"sunrise": [f"{date}T09:18"], "sunset": [f"{date}T15:14"]}})
    return route.continue_()


def look(**changes):
    (config / "spdpage" / "appearance.json").write_text(json.dumps({"theme": "nebula", **changes}))


def language(code):
    write("settings.yaml", {"title": "Home Server", "language": code, "disableUpdateCheck": True,
                            "theme": "dark", "color": "slate"})


def save(name, box=None, element=None):
    """One WebP per picture, small enough for the repository."""
    page.mouse.move(0, 0)
    settle()
    target = page.locator(element).first if element else page
    raw = config / "raw.png"
    target.screenshot(path=raw, **({"clip": box} if box else {}))
    Image.open(raw).convert("RGB").save(out / f"{name}.webp", quality=84, method=6)


def settle():
    """Pictures load when they come into view."""
    page.wait_for_timeout(500)
    page.wait_for_load_state("networkidle")
    missing = """() => [...document.images].filter((image) => {
        const box = image.getBoundingClientRect();
        const seen = box.bottom > 0 && box.top < innerHeight && box.width > 0;
        return seen && !(image.complete && image.naturalWidth > 0);
    }).map((image) => image.src)"""
    for _ in range(20):
        if not page.evaluate(missing):
            break
        page.wait_for_timeout(200)
    else:
        print("missing pictures:", set(page.evaluate(missing)))
    page.wait_for_timeout(300)


def show(width=1440, height=900, **changes):
    look(**changes)
    page.set_viewport_size({"width": width, "height": height})
    page.goto(page_url)
    page.wait_for_selector("#services")
    page.evaluate("document.fonts.ready")
    settle()


def top_of(selector):
    page.locator(selector).first.evaluate(
        "(item) => { item.style.scrollMarginTop = '20px'; item.scrollIntoView({ block: 'start', behavior: 'instant' }) }")
    settle()


def unlock():
    field = page.locator(".sp-access input")
    if field.count():
        field.fill(password)
        page.locator(".sp-access button").click()
        page.wait_for_selector(".sp-access", state="detached")
        page.wait_for_timeout(500)


def appearance_panel():
    page.locator(".sp-footer-button").nth(1).click()
    page.wait_for_timeout(900)
    unlock()
    top_of("header.sp-top")


def editor(label=None):
    page.keyboard.press("Escape")
    page.goto(page_url)
    page.wait_for_selector(".sp-footer-button")
    page.wait_for_load_state("networkidle")
    page.locator(".sp-footer-button").first.click()
    page.wait_for_timeout(900)
    unlock()
    if label:
        page.locator(".sp-links button", has_text=label).click()
        page.wait_for_timeout(500)


def gear(label):
    page.goto(page_url)
    page.wait_for_selector(".sp-footer-button")
    page.wait_for_load_state("networkidle")
    appearance_panel()
    page.locator(".sp-settings nav button", has_text=label).click()
    page.wait_for_timeout(700)


def open_entry(name):
    page.locator(".sp-list-main", has_text=name).first.click()
    page.wait_for_timeout(500)


def to(selector):
    page.locator(selector).first.evaluate("(item) => item.scrollIntoView({ block: 'start' })")
    page.wait_for_timeout(400)


def strip(name, parts):
    pictures = [Image.open(out / f"{part}.webp") for part in parts]
    gap = 24
    sheet = Image.new("RGB", (sum(item.width + gap for item in pictures) - gap, pictures[0].height), "white")
    left = 0
    for part, item in zip(parts, pictures):
        sheet.paste(item, (left, 0))
        left += item.width + gap
        (out / f"{part}.webp").unlink()
    sheet.save(out / f"{name}.webp", quality=84, method=6)


shutil.rmtree(out, ignore_errors=True)
out.mkdir(parents=True)
language("en")
look()
process = subprocess.Popen(["node", "server.js"], cwd=server, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={
    **os.environ, "PORT": port, "HOMEPAGE_ALLOWED_HOSTS": f"localhost:{port}", "HOMEPAGE_CONFIG_DIR": str(config)})
try:
    time.sleep(5)
    with sync_playwright() as play:
        browser = play.chromium.launch()
        errors = []

        def fresh(scale):
            context = browser.new_context(device_scale_factor=scale, reduced_motion="reduce", locale="en-GB")
            context.set_default_timeout(10000)
            context.route("**/api/**", mock)
            context.route("https://cdn.jsdelivr.net/**", icon)
            tab = context.new_page()
            tab.on("pageerror", lambda error: errors.append(str(error)))
            return tab

        # Desktop
        page = fresh(1)
        for theme in ("nebula", "orbit", "aurora", "glass", "sahara", "classic"):
            show(theme=theme, height=1000)
            save(f"desktop-{theme}")
        for wall in ("planet", "eclipse", "dawn"):
            show(theme="glass" if wall == "dawn" else "orbit", wallpaper=f"builtin:{wall}")
            save(f"desktop-wallpaper-{wall}")
        show(theme="nebula", layout="columns", height=1000)
        top_of("#services")
        save("desktop-columns")
        for icons in ("color", "tile", "glass", "flat", "tint"):
            show(theme="orbit", icons=icons, width=1100)
            save(f"icons-{icons}", element="#services section, #services .services-group")
        show(theme="nebula")
        save("hosts", element=".sp-hosts")
        page.locator(".sp-more-hosts").click()
        page.wait_for_timeout(500)
        save("hosts-all")
        show(theme="orbit")
        top_of(".sp-calendar")
        save("calendar", element=".sp-calendar")
        show(theme="nebula", linksView="small")
        page.locator(".sp-links-row button").nth(1).click()
        page.wait_for_timeout(300)
        save("links-small", box={"x": 0, "y": 0, "width": 1440, "height": 420})
        show(theme="orbit", linksView="large")
        page.locator(".sp-links-row button").nth(1).click()
        page.wait_for_timeout(300)
        save("links-large", box={"x": 0, "y": 0, "width": 1440, "height": 420})
        show(theme="aurora", linksView="single", menuOpens="window")
        page.locator(".sp-bar .sp-menu button").first.click()
        page.wait_for_timeout(300)
        save("links-window")
        show(theme="aurora", scale=125)
        save("scaling")
        show(theme="orbit", bookmarks="below")
        page.locator(".sp-links-row button").nth(1).click()
        settle()
        save("links-below")
        show(theme="nebula", bookmarks="bottom")
        top_of(".bookmark-group")
        save("links-bottom")
        show(theme="nebula")
        page.keyboard.type("ra")
        page.wait_for_timeout(900)
        save("search")

        # Settings and editor next to the page
        show(theme="orbit", height=1000)
        appearance_panel()
        save("settings-appearance")
        editor()
        top_of("#services")
        save("editor")
        editor("Hosts and disks")
        open_entry("Mini PC")
        top_of("header.sp-top")
        save("editor-host-beszel")
        browser_context = page.context
        browser_context.close()

        # Phone
        page = fresh(2)
        phone = {"width": 390, "height": 844}
        for theme in ("nebula", "orbit", "aurora", "glass", "sahara", "classic"):
            show(theme=theme, **phone)
            save(f"mobile-{theme}")
        show(theme="nebula", **phone)
        for name, selector in (("hosts", ".sp-hosts"), ("services", "#services"), ("calendar", ".sp-calendar")):
            top_of(selector)
            save(f"mobile-{name}")
        show(theme="nebula", **phone)
        page.locator(".sp-menu:visible button").first.click()
        page.wait_for_timeout(400)
        save("mobile-links")
        show(theme="nebula", **phone)
        appearance_panel()
        for code in ("de", "fr", "pl"):
            page.locator(".sp-settings nav button").nth(2).click() if page.locator(".sp-settings nav").count() else None
            page.locator(".sp-panel select").first.select_option(code)
            page.wait_for_timeout(2000)
            save(f"language-{code}")
        page.locator(".sp-panel select").first.select_option("en")
        page.wait_for_timeout(2000)
        for index, name in ((0, "theme"), (1, "layout"), (6, "about")):
            page.locator(".sp-panel-head button").first.click()
            page.locator(".sp-settings nav button").nth(index).click()
            page.wait_for_timeout(300)
            save(f"mobile-settings-{name}")
        strip("languages", ["language-de", "language-fr", "language-pl"])

        editor()
        save("mobile-editor")
        page.locator(".sp-group .sp-group-name").nth(1).click()
        open_entry("Plex")
        save("mobile-editor-shortcut")
        editor()
        page.locator(".sp-group .sp-group-name").nth(2).click()
        open_entry("Nextcloud")
        page.locator(".sp-editor form select").nth(1).select_option("tailscale")
        page.wait_for_timeout(400)
        to(".sp-help")
        save("mobile-editor-key-help")
        editor("Bookmarks")
        save("mobile-bookmarks")
        editor("Hosts and disks")
        save("mobile-hosts-list")
        open_entry("Mini PC")
        save("mobile-host-beszel")
        page.locator(".sp-help summary").click()
        to(".sp-help")
        save("mobile-host-beszel-disks")
        editor("Hosts and disks")
        open_entry("Raspberry Pi")
        save("mobile-host-glances")
        editor("Header widgets")
        save("mobile-header-widgets")
        page.locator(".sp-editor > button.sp-button", has_text="Add").click()
        page.locator(".sp-help input").fill("Oslo")
        page.locator(".sp-help input").press("Enter")
        page.wait_for_timeout(700)
        save("mobile-weather")
        gear("Page settings")
        save("mobile-page-settings")
        gear("Configuration files")
        save("mobile-files")
        gear("Backup")
        save("mobile-backup")
        browser.close()
        print("errors", errors, "unanswered", unknown)
finally:
    process.kill()
    shutil.rmtree(config, ignore_errors=True)
size = sum(item.stat().st_size for item in out.iterdir())
print(len(list(out.iterdir())), "pictures", round(size / 1e6, 1), "MB")

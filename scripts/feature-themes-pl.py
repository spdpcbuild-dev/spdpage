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
out = Path(sys.argv[2]).resolve()
lang=sys.argv[3]
themes=sys.argv[5:]
suffix="-pl" if lang=="pl" else ""
config = Path(tempfile.mkdtemp())
(config / "spdpage").mkdir()
port = sys.argv[4]
page_url = f"http://127.0.0.1:{port}/"
password = "demo-password"
GB, GIB, TB = 10**9, 2**30, 10**12

services = {
    "Infrastruktura": [
        ("AdGuard Home", "adguard-home", "DNS i blokowanie reklam", "adguard"),
        ("Portainer", "portainer", "Kontenery", "portainer"),
        ("Uptime Kuma", "uptime-kuma", "Stan usług", "uptimekuma"),
        ("Proxmox", "proxmox", "Maszyny wirtualne", "proxmox"),
    ],
    "Multimedia": [
        ("Plex", "plex", "Filmy i seriale", "plex"),
        ("Sonarr", "sonarr", "Seriale", "sonarr"),
        ("Radarr", "radarr", "Filmy", "radarr"),
        ("qBittorrent", "qbittorrent", "Pobieranie", "qbittorrent"),
    ],
    "Dom": [
        ("Immich", "immich", "Zdjęcia", "immich"),
        ("Home Assistant", "home-assistant", "Automatyka", "homeassistant"),
        ("Speedtest", "speedtest-tracker", "Połączenie", "speedtest"),
        ("Nextcloud", "nextcloud", "Pliki", None),
        ("Vaultwarden", "vaultwarden", "Hasła", None),
        ("Paperless-ngx", "paperless-ngx", "Dokumenty", None),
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


calendar = {"Premiery": {"icon": "google-calendar.png", "widget": {"type": "calendar", "showTime": True, "integrations": [
    {"type": "sonarr", "service_group": "Multimedia", "service_name": "Sonarr"},
    {"type": "radarr", "service_group": "Multimedia", "service_name": "Radarr"}]}}}
bookmarks = {
    "Aktualności": [("Hacker News", "hacker-news", "https://news.ycombinator.com"), ("Reddit", "reddit", "https://reddit.com")],
    "Programowanie": [("GitHub", "github", "https://github.com"), ("GitLab", "gitlab", "https://gitlab.com"),
                    ("Docker Hub", "docker", "https://hub.docker.com")],
    "Streaming": [("YouTube", "youtube", "https://youtube.com"), ("Twitch", "twitch", "https://twitch.tv"),
                  ("Spotify", "spotify", "https://open.spotify.com")],
}
hosts_file = [
    {"Główny serwer": {"type": "local", "disks": [
        {"path": "/", "name": "System"}, {"path": "/mnt/apps", "name": "Kontenery"},
        *[{"path": f"/mnt/{name}", "group": "Magazyn"} for name in ("films", "series", "photos")]]}},
    {"Mini PC": {"type": "beszel", "url": "http://192.0.2.10:8090", "username": "demo@example.com", "password": "demo",
                 "system": "minipc", "disks": [{"path": "/", "name": "System"}, {"path": "Kopie", "group": "Dyski USB"},
                                                {"path": "Archiwum", "group": "Dyski USB"}]}},
    {"Raspberry Pi": {"type": "glances", "url": "http://192.0.2.11:61208", "folded": True}},
    {"Stary laptop": {"type": "beszel", "url": "http://192.0.2.10:8090", "username": "demo@example.com",
                    "password": "demo", "folded": True}},
]


def write(name, data):
    (config / name).write_text(yaml.safe_dump(data, allow_unicode=True, sort_keys=False))


write("services.yaml", [{group: [service(*item) for item in items]} for group, items in services.items()]
      + [{"Kalendarz": [calendar]}])
write("bookmarks.yaml", [{group: [{name: [{"icon": f"{icon}.png", "href": href, "comment":"192.0.2.21:8010"}]} for name, icon, href in items]}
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
    host(0, "Główny serwer", 23, 0.84, 11.2, 31.2, 54, 42, [
        disk("/", 118 * GB, 500 * GB, "System"), disk("/mnt/apps", 412 * GB, TB, "Kontenery"),
        disk("/mnt/films", 7.4 * TB, 8 * TB, group="Magazyn"), disk("/mnt/series", 9.1 * TB, 16 * TB, group="Magazyn"),
        disk("/mnt/photos", 1.3 * TB, 4 * TB, group="Magazyn")]),
    host(1, "Mini PC", 61, 2.31, 5.1, 15.5, 67, 12, [
        disk("/", 38 * GB, 256 * GB, "System"), disk("Kopie", 640 * GB, TB, group="Dyski USB"),
        disk("Archiwum", 1.2 * TB, 2 * TB, group="Dyski USB")]),
    host(2, "Raspberry Pi", 9, 0.12, 1.4, 7.8, 48, 88, [disk("/", 21 * GB, 128 * GB)], folded=True),
    {"id": 3, "name": "Stary laptop", "online": False, "reason": "down", "folded": True, "disks": [],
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
    ("Home Assistant", ""): [{"label": "Salon", "value": "21.4 °C"}, {"label": "Włączone światła", "value": "3 / 18"},
                             {"label": "Energia dziś", "value": "6.2 kWh"}],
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
    if url.path == "/api/spdpage/alerts":
        response=route.fetch()
        data=response.json()
        data["status"]["active"]=["Główny serwer: dysk Magazyn zajęty w 92% (próg 85%)" if lang=="pl" else "Main server: disk Storage 92% full (threshold 85%)"]
        return route.fulfill(response=response,json=data)
    if url.path == "/api/spdpage/discovery":
        response=route.fetch()
        data=response.json()
        group="Infrastruktura"
        data.update(configured=True,pending=[
            {"id":"paperless","name":"Paperless","dns":"paperless.example.invalid","address":"192.0.2.21:8010","available":True,"baseline":True},
            {"id":"music","name":"Music","dns":"music.example.invalid","address":"192.0.2.22:4533","available":True}
        ],notices=[
            {"id":"backup","name":"Backup Manager","group":group,"created":int(time.time()*1000)},
            {"id":"uptime","name":"Uptime Kuma","group":group,"created":int(time.time()*1000),"proposal":{"type":"uptimekuma","url":"https://uptime.example.invalid"}}
        ],last={"at":int(time.time()*1000),"status":"ok"})
        data["widgetProposals"]=[{"id":"uptime","name":"Uptime Kuma","proposal":{"type":"uptimekuma","url":"https://uptime.example.invalid"}}]
        data["settings"]["widgetGroup"]=group
        data["settings"]["enabled"]=True
        return route.fulfill(response=response,json=data)
    return route.continue_()


def look(**changes):
    (config / "spdpage" / "appearance.json").write_text(json.dumps({"theme": "nebula", **changes}))


def language(code):
    write("settings.yaml", {"title": "Domowy serwer", "language": code, "disableUpdateCheck": True,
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



out.mkdir(parents=True,exist_ok=True)
language(lang)
look()
start=["node","server.js"] if (server/"server.js").exists() else ["node","node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",port]
log=(out/("server-"+lang+"-"+port+".log")).open("w")
process=subprocess.Popen(start,cwd=server,stdout=log,stderr=subprocess.STDOUT,env={
    **os.environ,"PORT":port,"HOSTNAME":"127.0.0.1","HOMEPAGE_ALLOWED_HOSTS":f"127.0.0.1:{port}","HOMEPAGE_CONFIG_DIR":str(config),"SPDPAGE_NO_WIZARD":"1","NEXT_TELEMETRY_DISABLED":"1"})
try:
    from urllib.request import urlopen
    for _ in range(180):
        if process.poll() is not None: raise RuntimeError("Server exited; see log")
        try:
            if urlopen(page_url+"api/healthcheck",timeout=2).status==200: break
        except OSError: time.sleep(.5)
    else: raise RuntimeError("Healthcheck timeout")
    with sync_playwright() as play:
        browser=play.chromium.launch(executable_path=os.environ.get("SPDPAGE_CHROMIUM") or shutil.which("google-chrome") or shutil.which("chromium"),args=["--no-sandbox"])
        context=browser.new_context(viewport={"width":1600,"height":1000},device_scale_factor=1,locale="pl-PL" if lang=="pl" else "en-GB",reduced_motion="reduce")
        context.set_default_timeout(45000)
        context.route("**/api/**", mock)
        context.route("https://cdn.jsdelivr.net/**",icon)
        context.route("**/*",lambda route: route.fallback() if route.request.url.startswith(page_url) or route.request.url.startswith("https://cdn.jsdelivr.net/") else route.abort())
        page=context.new_page()
        claim=page.request.get(page_url+"api/spdpage/session",timeout=60000)
        print("session",claim.status,flush=True)
        assert claim.ok and claim.json()["access"]=="setup"
        code=(config/"spdpage"/"setup-code").read_text().strip()
        assert page.request.post(page_url+"api/spdpage/session",data={"create":True,"password":password,"code":code},headers={"x-spdpage":"1"},timeout=60000).ok
        def name(en,pl):return pl if lang=="pl" else en
        def shot(base,theme):
            label=base+"-"+theme+suffix
            if not (out/(label+".webp")).exists(): save(label)
            print("captured "+label,flush=True)
        for theme in themes:
            print("theme "+theme+" "+lang,flush=True)
            if theme!="nebula":
                show(width=1600,height=1000,theme=theme,bookmarks="above",linksView="single",menuOpens="drop")
                page.get_by_role("button",name=name("Settings","Ustawienia"),exact=True).click()
                panel=page.get_by_role("dialog",name=name("Settings","Ustawienia"))
                panel.wait_for()
                panel.locator(".sp-settings-nav-group").first.wait_for()
                assert panel.locator(".sp-settings-nav-group").count()==4
                shot("settings-organized-107",theme)
                panel.get_by_role("button",name=name("Bookmark and widget proposals","Propozycje zakładek i widżetów"),exact=False).click()
                panel.get_by_text("paperless.example.invalid",exact=True).wait_for()
                panel.get_by_text("Uptime Kuma",exact=True).wait_for()
                shot("proposals-107",theme)
                panel.get_by_role("button",name=name("Notifications","Powiadomienia"),exact=True).click()
                panel.locator(".sp-notifications").wait_for()
                panel.get_by_text(name("Main server","Główny serwer"),exact=True).wait_for()
                panel.get_by_text(name("Application added: Backup Manager","Dodano aplikację: Backup Manager"),exact=False).wait_for()
                shot("notifications-107",theme)
                show(width=1600,height=1000,theme=theme,bookmarks="above",linksView="single",menuOpens="drop")
                page.locator(".sp-menu > button:visible").first.click()
                bar=page.locator(".sp-bookmark-edit-bar:visible")
                bar.wait_for()
                toggle=bar.get_by_role("switch")
                toggle.click()
                assert toggle.get_attribute("aria-checked")=="true"
                assert not page.locator("#footer .sp-footer-button[aria-pressed='true']").count()
                shot("bookmark-edit-107",theme)
                show(width=1600,height=1000,theme=theme)
                page.locator("#footer .sp-footer-button").first.click()
                editor_panel=page.locator("aside.sp-editor")
                editor_panel.wait_for()
                group=editor_panel.locator("details.sp-group").filter(has=page.locator("summary",has_text="Multimedia")).first
                group.locator("summary").click()
                group.get_by_role("button",name=name("Name and icon","Nazwa i ikona"),exact=True).click()
                hidden=editor_panel.get_by_role("switch",name=name("Hide on home page","Ukryj na stronie głównej"))
                hidden.wait_for()
                hidden.click()
                assert hidden.get_attribute("aria-checked")=="true"
                shot("section-visibility-107",theme)
            if theme!="orbit":
                show(width=1440,height=1000,theme=theme)
                editor()
                top_of("#services")
                shot("editor",theme)
            if theme!="nebula":
                show(width=1440,height=900,theme=theme)
                page.locator(".sp-more-hosts").click()
                page.wait_for_timeout(500)
                shot("hosts-all",theme)
            if theme!="aurora":
                show(width=1440,height=1000,theme=theme,linksView="single",menuOpens="window")
                page.locator(".sp-menu:visible > button").first.click()
                page.wait_for_timeout(400)
                shot("links-window",theme)
        browser.close()
        print("Feature variants complete:",lang,themes,flush=True)
finally:
    process.kill()
    shutil.rmtree(config,ignore_errors=True)

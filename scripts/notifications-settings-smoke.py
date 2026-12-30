"""Browser smoke against built SPDpage. Uses an isolated synthetic config and
controlled notification GET fixtures (no writes to real integrations).
Usage: SPDPAGE_CHROMIUM=/path/to/chromium python scripts/notifications-settings-smoke.py .next/standalone
"""
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright
import yaml


def dump(path, payload):
    path.write_text(yaml.safe_dump(payload, sort_keys=False), encoding="utf-8")


server = Path(sys.argv[1]).resolve()
with tempfile.TemporaryDirectory(prefix="spdpage-settings-smoke-") as work:
    config = Path(work)
    dump(config / "services.yaml", [])
    dump(config / "bookmarks.yaml", [])
    dump(config / "widgets.yaml", [])
    dump(config / "hosts.yaml", [])
    dump(config / "settings.yaml", {"title": "Synthetic settings smoke", "language": "pl", "hideVersion": True})
    (config / "spdpage").mkdir()
    (config / "spdpage" / "appearance.json").write_text(json.dumps({"theme": "nebula"}))
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    log = config / "server.log"
    with log.open("w") as stream:
        process = subprocess.Popen(
            ["node", "server.js"], cwd=server, stdout=stream, stderr=subprocess.STDOUT,
            env={**os.environ, "PORT": str(port), "HOSTNAME": "127.0.0.1",
                 "HOMEPAGE_ALLOWED_HOSTS": f"127.0.0.1:{port}", "HOMEPAGE_CONFIG_DIR": str(config),
                 "SPDPAGE_NO_WIZARD": "1", "NEXT_TELEMETRY_DISABLED": "1"},
        )
        try:
            for _ in range(120):
                if process.poll() is not None:
                    raise RuntimeError(log.read_text()[-3000:])
                try:
                    with urlopen(url + "/api/healthcheck", timeout=1) as response:
                        if response.status == 200:
                            break
                except OSError:
                    time.sleep(.25)
            else:
                raise RuntimeError("health check timeout")
            with sync_playwright() as pw:
                browser = pw.chromium.launch(
                    executable_path=os.environ.get("SPDPAGE_CHROMIUM") or shutil.which("google-chrome") or shutil.which("chromium"),
                    args=["--no-sandbox"],
                )
                context = browser.new_context(locale="pl-PL", viewport={"width": 1440, "height": 900})
                errors, writes = [], []

                def route_handler(route):
                    req = route.request
                    if not req.url.startswith(url + "/"):
                        return route.abort()
                    if req.url.endswith(("/api/spdpage/alerts", "/api/spdpage/discovery")):
                        if req.method != "GET":
                            writes.append(req.method)
                            return route.abort()
                        response = route.fetch()
                        data = response.json()
                        if req.url.endswith("/alerts"):
                            data["status"]["active"] = ["Fixture host: dysk stor2 zajęty w 96% (próg 85%)"]
                        else:
                            data["notices"] = [{"id": "test-notice", "name": "Fixture application", "group": "Lab", "created": 1}]
                        return route.fulfill(response=response, json=data)
                    return route.continue_()

                context.route("**/*", route_handler)
                page = context.new_page()
                page.on("pageerror", lambda error: errors.append(str(error)))
                assert page.request.get(url + "/api/spdpage/session").json()["access"] == "setup"
                code = (config / "spdpage" / "setup-code").read_text().strip()
                assert page.request.post(url + "/api/spdpage/session", data={"create": True, "password": "Synthetic smoke password", "code": code},
                                         headers={"x-spdpage": "1"}).ok
                page.goto(url, wait_until="networkidle")
                page.get_by_role("button", name="Ustawienia", exact=True).click()
                panel = page.get_by_role("dialog", name="Ustawienia")
                panel.wait_for()
                expected = [
                    ["Ustawienia strony", "Motyw i tapeta", "Układ strony", "Język i dostęp", "Na telefonie", "Strony dla domowników"],
                    ["Automatyzacja", "Propozycje zakładek i widżetów", "Powiadomienia", "Ustawienia powiadomień", "Aktualizacje aplikacji"],
                    ["Pliki konfiguracji", "Kreator i import", "Kopia zapasowa", "Diagnostyka"],
                    ["O SPDpage"],
                ]
                groups = panel.locator(".sp-settings-nav-group")
                actual = [group.locator("button .sp-settings-nav-label").all_inner_texts() for group in groups.all()]
                assert actual == expected, actual
                panel.get_by_role("button", name="Powiadomienia", exact=True).click()
                notifications = panel.locator(".sp-notifications")
                notifications.get_by_text("Fixture host", exact=True).wait_for()
                notifications.get_by_text("Dodano aplikację: Fixture application").wait_for()
                assert notifications.get_by_role("button").count() == 0
                assert notifications.get_by_role("link").count() == 0
                assert notifications.get_by_role("switch").count() == 0
                assert notifications.get_by_text("Problemy teraz").bounding_box()["y"] < notifications.get_by_text("Zdarzenia automatyzacji").bounding_box()["y"]
                if os.environ.get("SPDPAGE_NOTIFICATION_SCREENSHOT"):
                    page.screenshot(path=os.environ["SPDPAGE_NOTIFICATION_SCREENSHOT"])
                panel.get_by_role("button", name="Ustawienia powiadomień", exact=True).click()
                panel.get_by_role("switch").first.wait_for()
                assert not panel.get_by_text("Fixture host", exact=True).count()
                panel.get_by_role("button", name="Automatyzacja", exact=True).click()
                panel.get_by_role("switch").first.wait_for()
                assert not panel.get_by_text("Fixture application", exact=True).count()
                panel.get_by_role("button", name="Zamknij", exact=True).click()
                page.set_viewport_size({"width": 390, "height": 844})
                page.get_by_role("button", name="Ustawienia", exact=True).click()
                panel.get_by_role("button", name="Powiadomienia", exact=True).click()
                notifications.get_by_text("Fixture host", exact=True).wait_for()
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
                panel.get_by_role("button", name="Wstecz", exact=True).click()
                assert panel.get_by_role("button", name="Powiadomienia", exact=True).is_visible()
                assert not writes, writes
                assert not errors, errors
                context.close()
                browser.close()
                print("Notifications settings browser smoke PASS: grouped desktop/mobile navigation, read-only GET lists, preferences and automation separated.")
        finally:
            process.terminate()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()

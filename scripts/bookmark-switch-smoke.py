"""Browser acceptance smoke for independent bookmark controls on an isolated built SPDpage.
Run against the Next standalone from this checkout, with public, .next/static and src/skeleton copied in.
Uses synthetic local config and no external network requests.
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


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def verify(page, url, switch_case, config, appearance, width):
    (config / "spdpage" / "appearance.json").write_text(json.dumps(appearance))
    page.set_viewport_size({"width": width, "height": 844 if width < 800 else 900})
    page.goto(url, wait_until="domcontentloaded")
    page.locator("#footer .sp-footer-button").first.wait_for()
    if switch_case in ("single", "window"):
        page.locator(".sp-menu > button:visible").first.click()
        page.locator(".sp-pop:visible").first.wait_for()
    elif switch_case == "row":
        page.locator(".sp-links-row .sp-menu > button:visible").first.click()
        page.locator(".sp-pop:visible").first.wait_for()
    bar = page.locator(".sp-bookmark-edit-bar:visible")
    bar.wait_for()
    assert bar.count() == 1, (switch_case, width, bar.count())
    switch = bar.get_by_role("switch")
    assert switch.get_attribute("aria-checked") == "false"
    assert bar.locator("[role=status]").count() == 0
    initial_bar = bar.bounding_box()
    initial_switch = switch.bounding_box()
    # The toolbar must not shift between enabled, disabled and expired notices.
    def verify_geometry():
        current_bar = bar.bounding_box()
        current_switch = switch.bounding_box()
        for key in ("x", "y", "width", "height"):
            assert abs(initial_bar[key] - current_bar[key]) <= 1, (switch_case, width, key, initial_bar, current_bar)
            assert abs(initial_switch[key] - current_switch[key]) <= 1, (switch_case, width, key, initial_switch, current_switch)
        assert bar.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
    switch.focus()
    page.keyboard.press("Space")
    assert switch.get_attribute("aria-checked") == "true"
    status = bar.locator("[role=status]")
    assert status.get_attribute("data-state") == "enabled"
    verify_geometry()
    action = bar.locator("button.sp-icon-button")
    assert action.count() == 1
    assert status.bounding_box()["x"] >= initial_switch["x"] + initial_switch["width"]
    assert action.bounding_box()["x"] >= status.bounding_box()["x"] + status.bounding_box()["width"]
    pencil = page.locator(".sp-bookmark-item button[aria-label*='Photos']:visible")
    pencil.wait_for()
    assert not page.locator("#footer .sp-footer-button[aria-pressed='true']").count()
    assert not page.locator(".sp-content[data-editing='true']").count()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1")
    switch.click()
    assert status.get_attribute("data-state") == "disabled"
    verify_geometry()
    assert not pencil.count()
    if switch_case == "single" and width > 800:
        status.wait_for(state="hidden", timeout=7000)
        verify_geometry()
    switch.click()
    pencil.click()
    form = page.locator("aside.sp-editor[data-page='bookmark']")
    form.wait_for()
    assert form.locator("input").evaluate_all(
        "(inputs) => inputs.some((input) => input.value === '192.0.2.1:8080')")
    assert not page.locator("#footer .sp-footer-button[aria-pressed='true']").count()
    assert not page.locator(".sp-content[data-editing='true']").count()
    form.get_by_role("button", name="Back", exact=True).click()
    listing = page.locator("aside.sp-editor[data-page='bookmarks']")
    listing.wait_for()
    if switch_case == "single" and width > 800:
        # Going back from a bookmark shows its section unfolded.
        group = listing.locator(".sp-group[data-open='true']").filter(has_text="Media")
        assert group.count() == 1
        header = group.locator(".sp-group-head")
        assert header.get_by_role("button", name="Media", exact=True).get_attribute("aria-expanded") == "true"
        assert header.get_by_role("button", name="Name and icon: Media").count() == 1
        head_box = header.bounding_box()
        order_box = header.locator(".sp-group-order").bounding_box()
        if head_box["width"] > 370:
            assert abs(head_box["x"] + head_box["width"] / 2 - order_box["x"] - order_box["width"] / 2) <= 2
        assert header.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
        assert header.evaluate("node => parseFloat(getComputedStyle(node).borderBottomWidth) > 0")
        assert header.locator(".sp-group-edit").evaluate("node => parseFloat(getComputedStyle(node).borderTopWidth) == 0")
        assert listing.get_by_role("button", name="Move down: Photos").count() == 1
        listing.get_by_role("button", name="Move down: Photos").click()
        # Real write to synthetic YAML only; do not reorder services.
        for _ in range(50):
            items = yaml.safe_load((config / "bookmarks.yaml").read_text())[0]["Media"]
            if list(items[0]) == ["Radio"]:
                break
            page.wait_for_timeout(100)
        else:
            raise AssertionError("Bookmark change of order was not persisted")
    if switch_case in ("single", "window"):
        # The single menu has one button; group ordering is independent of page order.
        listing.get_by_role("button", name="Above the hosts, as a button", exact=True).wait_for()
        listing.get_by_role("button", name="Below the hosts, as a button", exact=True).wait_for()
        assert listing.get_by_role("button", name="Above the hosts, as buttons", exact=True).count() == 0
        listing.get_by_role("button", name="Settings of the bookmarks menu", exact=True).click()
        menu_settings = page.locator("aside.sp-editor[data-page='menu']")
        menu_settings.wait_for()
        groups = menu_settings.locator(".sp-menu-group")
        assert groups.count() == 2
        for group in groups.all():
            head = group.locator(":scope > summary")
            order_controls = head.locator(".sp-menu-group-order")
            bounds, controls = head.bounding_box(), order_controls.bounding_box()
            assert bounds["height"] <= 60, (width, bounds)
            assert abs(bounds["y"] + bounds["height"] / 2 - controls["y"] - controls["height"] / 2) <= 2
            if bounds["width"] > 370:
                assert abs(bounds["x"] + bounds["width"] / 2 - controls["x"] - controls["width"] / 2) <= 2
            assert head.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
            arrow_boxes = [button.bounding_box() for button in order_controls.get_by_role("button").all()]
            assert len(arrow_boxes) == 2 and abs(arrow_boxes[0]["y"] - arrow_boxes[1]["y"]) <= 1
        first = groups.first
        first.locator(".sp-menu-group-label").click()
        assert first.get_attribute("open") is not None
        first.locator(".sp-menu-group-label").click()
        assert first.get_attribute("open") is None
        menu_settings.get_by_role("button", name="Back", exact=True).click()
        listing.wait_for()
        print(f"PASS single-menu settings row and singular labels {switch_case} {width}")
    listing.get_by_role("button", name="Back", exact=True).click()
    listing.wait_for(state="hidden")
    assert not page.locator("#footer .sp-footer-button[aria-pressed='true']").count()
    print(f"PASS {switch_case} {width}")


def main(server, proposals_only=False):
    with tempfile.TemporaryDirectory(prefix="spdpage-bookmark-smoke-") as work:
        config = Path(work)
        dump(config / "services.yaml", [{"Services": [{"Fixture": {"href": "https://service.example.invalid"}}]}])
        dump(config / "bookmarks.yaml", [
            {"Media": [
                {"Photos": [{"abbr": "PH", "href": "https://photos.example.invalid", "comment": "192.0.2.1:8080"}]},
                {"Radio": [{"abbr": "RA", "href": "https://radio.example.invalid"}]},
            ]},
            {"Other": [{"Other link": [{"abbr": "OT", "href": "https://other.example.invalid"}]}]},
        ])
        dump(config / "widgets.yaml", [])
        dump(config / "settings.yaml", {"title": "Bookmark acceptance", "language": "en", "hideVersion": True, "theme": "dark"})
        dump(config / "hosts.yaml", [])
        (config / "spdpage").mkdir()
        (config / "spdpage" / "appearance.json").write_text(json.dumps({"theme": "nebula", "hosts": "classic"}))
        listen = port()
        url = f"http://127.0.0.1:{listen}"
        log = config / "server.log"
        with log.open("w") as stream:
            process = subprocess.Popen(
                ["node", "server.js"], cwd=server, stdout=stream, stderr=subprocess.STDOUT,
                env={**os.environ, "PORT": str(listen), "HOSTNAME": "127.0.0.1",
                     "HOMEPAGE_ALLOWED_HOSTS": f"127.0.0.1:{listen}", "HOMEPAGE_CONFIG_DIR": str(config),
                     "SPDPAGE_NO_WIZARD": "1", "NEXT_TELEMETRY_DISABLED": "1"})
            try:
                for _ in range(100):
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
                    browser = pw.chromium.launch(executable_path=os.environ.get("SPDPAGE_CHROMIUM") or shutil.which("google-chrome") or shutil.which("chromium"),
                                                 args=["--no-sandbox"])
                    context = browser.new_context(locale="en-US", viewport={"width": 1440, "height": 900})
                    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url + "/") else route.abort())
                    # Fixtures change config outside the UI; avoid the deliberate stale-config reload
                    # on a fresh page while preserving real reload behaviour within each test case.
                    context.add_init_script("localStorage.removeItem('hash')")

                    page = context.new_page()
                    errors = []
                    page.on("pageerror", lambda err: errors.append(str(err)))
                    assert page.request.get(url + "/api/spdpage/session").json()["access"] == "setup"
                    code = (config / "spdpage" / "setup-code").read_text().strip()
                    claim = page.request.post(url + "/api/spdpage/session", data={"create": True, "password": "Synthetic smoke password", "code": code},
                                              headers={"x-spdpage": "1"})
                    assert claim.ok, claim.status
                    fixtures = [
                        ("single", {"theme": "nebula", "bookmarks": "above", "linksView": "single", "menuOpens": "drop"}, 1440),
                        ("window", {"theme": "glass", "bookmarks": "above", "linksView": "single", "menuOpens": "window"}, 1440),
                        ("row", {"theme": "nebula", "bookmarks": "below", "linksView": "large"}, 1440),
                        ("bottom", {"theme": "nebula", "bookmarks": "bottom", "layout": "columns"}, 1440),
                        ("classic", {"theme": "classic", "bookmarks": "bottom"}, 1440),
                        ("single", {"theme": "nebula", "bookmarks": "above", "linksView": "single", "menuOpens": "drop"}, 390),
                        ("window", {"theme": "glass", "bookmarks": "above", "linksView": "single", "menuOpens": "window"}, 390),
                        ("single", {"theme": "nebula", "bookmarks": "above", "linksView": "single", "menuOpens": "drop"}, 320),
                        ("bottom", {"theme": "nebula", "bookmarks": "bottom"}, 390),
                        ("classic", {"theme": "classic", "bookmarks": "bottom"}, 390),
                    ]
                    for case, appearance, width in ([] if proposals_only else fixtures):
                        verify(page, url, case, config, {"hosts": "classic", **appearance}, width)
                    # Reproduce the reported Polish phone layout, including the disappearing notice,
                    # and check the same controls with each supported language on a narrow phone.
                    settings = yaml.safe_load((config / "settings.yaml").read_text())
                    (config / "spdpage" / "appearance.json").write_text(json.dumps(fixtures[0][1]))
                    notices = {
                        "pl": ("Włączono tryb edycji zakładek", "Wyłączono tryb edycji zakładek"),
                        "en": ("Bookmark editing enabled", "Bookmark editing disabled"),
                        "de": ("Lesezeichen-Bearbeitung aktiviert", "Lesezeichen-Bearbeitung deaktiviert"),
                        "es": ("Edición de marcadores activada", "Edición de marcadores desactivada"),
                        "fr": ("Modification des favoris activée", "Modification des favoris désactivée"),
                        "it": ("Modifica dei segnalibri attivata", "Modifica dei segnalibri disattivata"),
                    }
                    for language in ([] if proposals_only else notices):
                        dump(config / "settings.yaml", {**settings, "language": language})
                        assert page.request.get(url + "/api/revalidate").ok
                        # A fresh tab avoids stale client state when the server language changes.
                        page.close()
                        page = context.new_page()
                        page.on("pageerror", lambda err: errors.append(str(err)))
                        page.set_viewport_size({"width": 320, "height": 844})
                        page.goto(url, wait_until="networkidle")
                        page.locator("#footer .sp-footer-button").first.wait_for()
                        page.wait_for_timeout(1200)
                        page.wait_for_load_state("networkidle")
                        menu_button = page.locator(".sp-menu > button:visible").first
                        bar = page.locator(".sp-bookmark-edit-bar:visible")
                        # On slow hydration the first click can arrive before React attaches.
                        for _ in range(10):
                            if menu_button.get_attribute("aria-expanded") == "false":
                                menu_button.click()
                            if bar.is_visible():
                                break
                            page.wait_for_timeout(300)
                        bar.wait_for()
                        toggle = bar.get_by_role("switch")
                        start = bar.bounding_box()
                        toggle.click()
                        status = bar.get_by_role("status")
                        assert status.get_attribute("data-state") == "enabled"
                        assert status.inner_text() == notices[language][0], (language, status.inner_text())
                        icon = bar.locator("button.sp-icon-button")
                        switch_box, notice_box, action_box = toggle.bounding_box(), status.bounding_box(), icon.bounding_box()
                        assert switch_box["x"] + switch_box["width"] <= notice_box["x"]
                        assert notice_box["x"] + notice_box["width"] <= action_box["x"]
                        assert action_box["x"] + action_box["width"] <= start["x"] + start["width"] + 1
                        assert bar.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
                        toggle.click()
                        assert status.get_attribute("data-state") == "disabled"
                        assert status.inner_text() == notices[language][1], (language, status.inner_text())
                        assert abs(start["height"] - bar.bounding_box()["height"]) <= 1, (language, start, bar.bounding_box())
                        print(f"PASS narrow toolbar {language}")
                    dump(config / "settings.yaml", settings)
                    assert page.request.get(url + "/api/revalidate").ok
                    for width in [1440, 390]:
                        page.set_viewport_size({"width": width, "height": 900 if width > 800 else 844})
                        page.goto(url, wait_until="networkidle")
                        page.locator("#footer .sp-footer-button").first.wait_for()
                        page.get_by_role("button", name="Settings", exact=True).click()
                        settings_panel = page.get_by_role("dialog", name="Settings")
                        settings_panel.get_by_role("button", name="Bookmark and widget proposals", exact=True).click()
                        proposal = settings_panel.get_by_role("region", name="Bookmark and widget proposals")
                        proposal.wait_for()
                        bookmarks = proposal.get_by_role("region", name="Bookmark proposals")
                        widgets = proposal.get_by_role("region", name="Widget proposals")
                        bookmarks.wait_for()
                        widgets.wait_for()
                        assert page.get_by_role("dialog").count() == 1
                        assert settings_panel.locator(".sp-panel-scroll").count() == 1
                        assert proposal.locator(".sp-panel-scroll").count() == 0
                        assert bookmarks.bounding_box()["y"] < widgets.bounding_box()["y"]
                        assert abs(bookmarks.bounding_box()["x"] - widgets.bounding_box()["x"]) <= 1
                        assert proposal.locator(".sp-discovery-column").first.evaluate(
                            "node => parseFloat(getComputedStyle(node).borderBottomWidth) > 0")
                        assert proposal.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
                        if width < 800:
                            settings_panel.get_by_role("button", name="Back", exact=True).click()
                            settings_panel.get_by_role("button", name="Bookmark and widget proposals", exact=True).wait_for()
                        else:
                            settings_panel.get_by_role("button", name="Automation", exact=True).click()
                        proposal.wait_for(state="hidden")
                        settings_panel.get_by_role("button", name="Close", exact=True).click()
                        settings_panel.wait_for(state="hidden")
                        print(f"PASS proposal settings page, horizontal separator and shared scroll {width}")
                    assert not errors, errors
                    browser.close()
            finally:
                process.terminate()
                try:
                    process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), "--proposals-only" in sys.argv[2:])

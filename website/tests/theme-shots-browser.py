#!/usr/bin/env python3
"""Actual Chromium regression for themed feature screenshots.

Usage: python3 website/tests/theme-shots-browser.py [--base https://.../]
Without --base, serves website/dist locally and uses real built assets.
No private configuration or third-party requests; requires playwright and Chromium.
"""
import argparse
import contextlib
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import shutil
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

THEMES = ["aurora", "nebula", "orbit", "glass", "sahara"]
FEATURES = ["editor", "proposals-107", "settings-organized-107", "bookmark-edit-107", "notifications-107", "section-visibility-107", "hosts-all", "links-window"]


def verify(page, base, locale, active, navigate=True):
    suffix = "-pl" if locale == "pl" else ""
    address = base + ("pl/" if locale == "pl" else "")
    if navigate:
        page.goto(address, wait_until="domcontentloaded")
    else:
        page.wait_for_url(address)
        page.wait_for_load_state("domcontentloaded")
    page.locator("img[data-theme-shots]").first.wait_for()
    consent = page.locator('[data-consent="no"]')
    if consent.is_visible():
        consent.click()
    assert page.locator("html").get_attribute("data-theme") == active
    images = page.locator("img[data-theme-shots]")
    assert images.count() == len(FEATURES)
    page.locator(".themes").scroll_into_view_if_needed()
    for theme in THEMES:
        page.locator(f'[data-theme-id="{theme}"]').click()
        assert page.locator("html").get_attribute("data-theme") == theme
        visible = page.locator(".shot:visible")
        assert visible.count() == 1 and visible.get_attribute("data-for") == theme
        for size in ("desktop", "mobile"):
            img = visible.locator(f'img[src*="{size}-"]')
            assert img.count() == 1
            assert img.get_attribute("src").endswith(f"{size}-{theme}{suffix}.webp")
        for idx, feature in enumerate(FEATURES):
            img = images.nth(idx)
            expected = f"{feature}-{theme}{suffix}.webp"
            assert img.get_attribute("src").endswith(expected)
            mapping = json.loads(img.get_attribute("data-theme-shots"))
            assert list(mapping) == THEMES
            assert img.get_attribute("loading") == "lazy"
            assert img.get_attribute("width") == str(mapping[theme]["width"])
            assert img.get_attribute("height") == str(mapping[theme]["height"])
            assert img.get_attribute("alt") == mapping[theme]["alt"]
            img.scroll_into_view_if_needed()
            img.evaluate("img => img.decode()")
            assert img.evaluate("img => img.complete && img.naturalWidth > 0")
        # Next click must be reachable; only the selected URLs exist as srcs.
        page.locator(".themes").scroll_into_view_if_needed()
        assert all(theme + suffix + ".webp" in value for value in images.evaluate_all("a => a.map(i => i.getAttribute('src'))"))
        print(f"PASS {locale} {theme}: gallery + eight actual feature image loads", flush=True)
    return THEMES[-1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base")
    args = parser.parse_args()
    server = None
    if args.base:
        base = args.base.rstrip("/") + "/"
    else:
        directory = Path(__file__).resolve().parents[1] / "dist"
        assert directory.is_dir(), "Build the website first"
        class Quiet(SimpleHTTPRequestHandler):
            def log_message(self, *_):
                pass
        server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=directory))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("SPDPAGE_CHROMIUM") or shutil.which("google-chrome") or shutil.which("chromium"), args=["--no-sandbox"])
            context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
            page = context.new_page()
            failures = []
            page.on("pageerror", lambda e: failures.append(str(e)))
            active = verify(page, base, "en", "aurora")
            page.locator('.tongues a[hreflang="pl"]').click()
            active = verify(page, base, "pl", active, navigate=False)
            page.goto(base + "pl/homepage/", wait_until="domcontentloaded")
            compare = page.locator("img[data-theme-shots]")
            assert compare.count() == 1
            assert compare.get_attribute("src").endswith(f"editor-{active}-pl.webp")
            compare.scroll_into_view_if_needed()
            compare.evaluate("img => img.decode()")
            assert compare.evaluate("img => img.naturalWidth > 0")
            page.goto(base + "pl/", wait_until="domcontentloaded")
            page.set_viewport_size({"width": 390, "height": 844})
            page.locator('[data-theme-id="nebula"]').click()
            assert page.locator(".shot:visible").get_attribute("data-for") == "nebula"
            mobile = page.locator(".shot:visible img[src*=mobile-]")
            assert mobile.get_attribute("src").endswith("mobile-nebula-pl.webp")
            for i, feature in enumerate(FEATURES):
                assert page.locator("img[data-theme-shots]").nth(i).get_attribute("src").endswith(f"{feature}-nebula-pl.webp")
            page.locator('.tongues a[hreflang="en"]').click()
            page.wait_for_url(base)
            page.wait_for_load_state("domcontentloaded")
            assert page.locator("html").get_attribute("data-theme") == "nebula"
            assert page.locator("img[data-theme-shots]").first.get_attribute("src").endswith("editor-nebula.webp")
            assert not failures, failures
            browser.close()
            print("PASS locale persistence and comparison illustration")
    finally:
        if server:
            server.shutdown()


if __name__ == "__main__":
    main()

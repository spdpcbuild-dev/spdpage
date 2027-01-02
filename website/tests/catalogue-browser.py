"""Acceptance: product-site search, categories, localized visual variants, branch version."""
import argparse, json, os, shutil, socket, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("site",type=Path);parser.add_argument("--version",required=True);args=parser.parse_args()
site=args.site.resolve()
root=Path(__file__).resolve().parents[2]
expected=len(json.loads((root/"src/spdpage/widget-options.json").read_text()))
with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
url=f"http://127.0.0.1:{port}";server=subprocess.Popen(["python3","-m","http.server",str(port),"--bind","127.0.0.1","--directory",str(site)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("google-chrome") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
        for lang in ("en","pl"):
            for width in (1440,1024,390):
                context=browser.new_context(viewport={"width":width,"height":990},locale="pl-PL" if lang=="pl" else "en-GB")
                context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(url+"/") else route.abort())
                page=context.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
                page.goto(url+("/pl/" if lang=="pl" else "/"))
                page.locator("#widget-category").wait_for()
                home_url=url+("/pl/" if lang=="pl" else "/")
                if page.locator(".burger").is_visible():
                    page.locator(".burger").click()
                link=page.locator("#menu a").filter(has_text="Zalecane aplikacje" if lang=="pl" else "Recommended apps")
                assert link.count()==1
                assert page.locator("#widgets a[href$='recommended-stack/']").count()==0
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1"), "home horizontal overflow"
                link.click()
                assert page.url==home_url+"recommended-stack/"
                assert page.locator("main table").count()==1
                assert page.locator("main table tbody tr").count()==13
                assert page.locator("#widget-category, .catalogue-form, .wall").count()==0
                assert page.locator("#menu a[aria-current=page]").count()==1
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1"), "recommended apps horizontal overflow"
                page.goto(home_url)
                page.locator("#widget-category").wait_for()
                cards=page.locator(".wall li")
                assert cards.count()==expected
                assert args.version in page.locator("#widgets .lede").inner_text()
                assert page.get_by_label("Kategoria Widgetu" if lang=="pl" else "Widget category").count()==1
                field=page.get_by_label("Wyszukaj widget" if lang=="pl" else "Search for widget")
                field.fill("Netdata");assert cards.count()==1 and "Netdata" in cards.first.inner_text()
                field.fill("");page.locator("#widget-category").select_option("monitoring")
                count=cards.count();assert 0<count<expected
                field.fill("Netdata");assert cards.count()==1
                field.fill("Plex");assert cards.count()==0
                page.locator("#widget-category").select_option("");assert cards.count()>=1
                field.fill("Netdata");page.locator(".wall li img").scroll_into_view_if_needed()
                img=page.locator(".wall li img")
                page.wait_for_function("document.querySelector('.wall li img')?.complete && document.querySelector('.wall li img')?.naturalWidth > 0")
                assert f"-{lang}-" in img.get_attribute("src")
                for theme in ("orbit","glass"):
                    page.locator(f'[data-theme-id="{theme}"]').click()
                    scheme="dark" if theme=="orbit" else "light"
                    assert img.get_attribute("src").endswith(f"-{lang}-{scheme}.webp")
                page.locator(".wall li a").click();page.locator(".catalogue-views").wait_for()
                assert page.locator(".catalogue-views img").count()==2
                assert page.locator(".catalogue-comparison img").count()==1
                compare_img=page.locator(".catalogue-comparison img")
                assert f"-{lang}-" in compare_img.get_attribute("src")
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1")
                page.goto(home_url+"homepage/")
                assert page.locator(".comparison-pair").count()>=3
                for source in page.locator(".comparison-pair img").evaluate_all("imgs => imgs.map(i=>i.getAttribute('src'))"):
                    assert f"-{lang}-" in source
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth+1")
                assert not errors,errors
                context.close()
                print(f"PASS {lang} {width}")
        browser.close()
finally:
    server.terminate();server.wait(timeout=10)

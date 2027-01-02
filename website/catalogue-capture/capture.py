"""Render real native widget components from the checked-out branch. All data are synthetic."""
import argparse, json, os, subprocess, socket, time, hashlib
from pathlib import Path
from datetime import datetime, timedelta, timezone
from io import BytesIO
from urllib.parse import urlparse, parse_qsl
from PIL import Image
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--out",type=Path,required=True)
parser.add_argument("--port",type=int,default=3997)
parser.add_argument("--types",help="Comma-separated widget identifiers; default all")
parser.add_argument("--view",choices=("standard","extended"),default="standard")
parser.add_argument("--languages",default="en,pl")
parser.add_argument("--schemes",default="dark,light")
args=parser.parse_args()
root=Path(__file__).resolve().parents[2]
all_items=json.loads((Path(__file__).parent/"fixtures.json").read_text())
# Reuse the audited native history fixtures rather than duplicating their payloads.
by_type={item["type"]:item for item in all_items}
for fixture in sorted((root/"scripts/widget-gallery-metrics").glob("*fixtures.json")):
    for readings in json.loads(fixture.read_text()):
        item=by_type.get(readings["type"])
        if item:
            item["metricSteps"]=readings["steps"]
            item["options"]={**item.get("options",{}),**readings["options"]}
items=[w for w in all_items if not args.types or w["type"] in args.types.split(",")]
assert items
icons=root/"public/spdpage/icons"
index=json.loads((icons/"index.json").read_text())
out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
vite=next(root.glob("node_modules/.pnpm/vite@*/node_modules/vite/bin/vite.js"))
base=f"http://127.0.0.1:{args.port}"
by_name={w["name"]:w for w in items}
scene={}; unknown=[]; errors=[]; seen=set(); captures=[]
def route_request(route):
    parsed=urlparse(route.request.url);q=dict(parse_qsl(parsed.query));path=parsed.path
    if parsed.netloc!=f"127.0.0.1:{args.port}":return route.abort()
    if path=="/gallery-fixture":return route.fulfill(json={"widgets":items, **scene})
    if path.startswith("/gallery-icon/"):
        name=path.rsplit("/",1)[-1].removesuffix(".webp")
        if name not in index:unknown.append(path);return route.fulfill(status=404)
        offset,size,_=index[name]
        with (icons/"pack.bin").open("rb") as f:f.seek(offset);return route.fulfill(content_type="image/webp",body=f.read(size))
    if path.startswith("/gallery-asset/"):
        asset=Path(__file__).parent/"icons"/path.rsplit("/",1)[-1]
        if asset.is_file():return route.fulfill(content_type="image/svg+xml" if asset.suffix==".svg" else "image/webp",body=asset.read_bytes())
        unknown.append(path);return route.fulfill(status=404)
    if path=="/gallery-iframe":
        return route.fulfill(content_type="text/html",body="<html lang='"+scene["language"]+"'><body style='background:#182533;color:#eef6ff;font:18px sans-serif;text-align:center;padding:25px'><h2>"+("Usługa testowa" if scene["language"]=="pl" else "Demo service")+"</h2><p>24 / 24</p></body></html>")
    if path=="/gallery-camera.jpg" or (path=="/_next/image" and q.get("url")=="/gallery-camera.jpg"):return route.fulfill(content_type="image/jpeg",body=(root/"docs/assets/blossom_valley.jpg").read_bytes())
    if path=="/api/services/proxy":
        name=q.get("service");endpoint=q.get("endpoint","")
        item=by_name.get(name)
        if item:
            data={**item["compact"],**item.get("detail_proxy",{}),**item.get("localizedData",{}).get(scene["language"],{}),**(item["metricSteps"][scene["step"]] if item.get("metricSteps") else {})}
            if endpoint in data:seen.add((name,endpoint));return route.fulfill(json=data[endpoint])
        unknown.append((name,endpoint));return route.fulfill(status=404,json={"error":"Fixture not defined"})
    if path=="/api/spdpage/extended":
        item=by_name.get(q.get("service"))
        if item and "extended" in item:
            if q.get("image") and item.get("fixture_image"):return route.fulfill(content_type="image/jpeg",body=(root/"docs/assets/blossom_valley.jpg").read_bytes())
            seen.add((q.get("service"),"extended"));return route.fulfill(json=item["extended"])
        unknown.append((q.get("service"),path));return route.fulfill(status=404,json={"error":"Fixture not defined"})
    if path=="/api/spdpage/netdata":
        item=by_name.get(q.get("service"));endpoint=q.get("mode","")
        if q.get("host"):endpoint+="/"+q["host"]
        if q.get("chart"):endpoint+="/"+q["chart"]
        if item and endpoint in item.get("netdata",{}):seen.add((q.get("service"),endpoint));return route.fulfill(json=item["netdata"][endpoint])
        unknown.append((q.get("service"),path));return route.fulfill(status=404,json={"error":"Fixture not defined"})
    if path=="/api/spdpage/hosts":return route.fulfill(json={"hosts":[]})
    if path.startswith("/api/"):unknown.append((q.get("service"),path));return route.fulfill(status=404,json={"error":"Fixture not defined"})
    return route.continue_()
with (out/"server.log").open("w") as log:
    proc=subprocess.Popen(["node",str(vite),"--config",str(Path(__file__).parent/"vite.config.mjs"),"--host","127.0.0.1","--port",str(args.port),"--strictPort"],cwd=root,stdout=log,stderr=subprocess.STDOUT)
    try:
        for i in range(120):
            try:
                with socket.create_connection(("127.0.0.1",args.port),timeout=1):break
            except OSError:
                if proc.poll() is not None:raise RuntimeError("Vite terminated")
                time.sleep(.5)
        else:raise RuntimeError("Vite not reachable")
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox","--disable-dev-shm-usage"])
            for language in args.languages.split(","):
                for mode in args.schemes.split(","):
                    scene.update(language=language,mode=mode,theme="nebula" if mode=="dark" else "glass",view=args.view,step=2 if args.view=="standard" else 0)
                    context=browser.new_context(viewport={"width":1440,"height":1200},color_scheme=mode,reduced_motion="reduce",locale="pl-PL" if language=="pl" else "en-GB",timezone_id="UTC")
                    context.route("**/*",route_request)
                    page=context.new_page()
                    page.clock.set_fixed_time(datetime(2027,1,2,8,tzinfo=timezone.utc))
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    page.goto(base+"/website/catalogue-capture/index.html",timeout=180000)
                    page.wait_for_selector("#services",timeout=120000)
                    page.evaluate("document.fonts.ready")
                    page.wait_for_timeout(1600)
                    if args.view=="extended":
                        for step in (1,2):
                            scene["step"]=step
                            page.clock.set_fixed_time(datetime(2027,1,2,8,tzinfo=timezone.utc)+timedelta(seconds=30*step))
                            page.evaluate("window.advanceGallery()")
                            page.wait_for_timeout(600)
                    for w in items:
                        card=page.locator(f'li.service[data-type="{w["type"]}"] .service-card')
                        card.scroll_into_view_if_needed()
                        page.wait_for_timeout(90)
                        content=card.inner_text()
                        # A real icon must be visible (pack asset or the editor's service glyph).
                        icon=card.locator(".service-icon")
                        assert icon.locator("svg path, [data-section-icon]").count() or icon.locator("img").evaluate("img=>img.complete && img.naturalWidth>0"),w["type"]
                        if len(content.splitlines())<3 and w["type"] not in ("iframe","mjpeg"):raise ValueError((w["type"],content))
                        if "NaN" in content or "undefined" in content or "Fixture not defined" in content:raise ValueError((w["type"],content))
                        name=f'{w["type"]}-{language}-{mode}.webp'
                        im=Image.open(BytesIO(card.screenshot(animations="disabled"))).convert("RGB")
                        im.save(out/name,quality=91,method=4)
                        captures.append({"file":name,"size":list(im.size),"text":content,"sha256":hashlib.sha256((out/name).read_bytes()).hexdigest(),"icon":w.get("iconAsset") or w.get("sectionIcon") or w.get("icon") or "application-glyph","extendedSupported":page.evaluate("(id)=>Boolean(window.catalogueCapabilities[id])",w["type"])})
                    context.close()
            browser.close()
        assert not unknown and not errors,(unknown,errors)
    finally:
        proc.terminate()
        try:proc.wait(timeout=10)
        except subprocess.TimeoutExpired:proc.kill()
        (out/"capture.json").write_text(json.dumps({"captures":captures,"routes":sorted(seen),"unknown":unknown,"errors":errors,"source":subprocess.check_output(["git","rev-parse","HEAD"],cwd=root,text=True).strip(),"view":args.view,"fixture":True},ensure_ascii=False,indent=2)+"\n")
print(f"Captured {len(captures)} native widget cards in {out}")

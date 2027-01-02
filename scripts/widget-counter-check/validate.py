from playwright.sync_api import sync_playwright
from pathlib import Path
import argparse
import json
import os
from PIL import Image
from io import BytesIO
parser=argparse.ArgumentParser(description="Native counter layout regression across screenshot-inspired fictional values")
parser.add_argument("--out",type=Path,required=True)
parser.add_argument("--port",type=int,default=4671)
args=parser.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
import subprocess,time,socket
root=Path(__file__).resolve().parents[2]
vite=next(root.glob('node_modules/.pnpm/vite@*/node_modules/vite/bin/vite.js'))
server=subprocess.Popen(['node',str(vite),'--config','scripts/widget-counter-check/vite.config.mjs','--host','127.0.0.1','--port',str(args.port),'--strictPort'],cwd=root,stdout=open(out/'server.log','w'),stderr=subprocess.STDOUT)
for _ in range(60):
 try:
  with socket.create_connection(('127.0.0.1',args.port),timeout=1):break
 except OSError: time.sleep(1)
else: raise RuntimeError('Vite unavailable')
results=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for width in [335,275,350,700]:
  for lang in ['en','pl']:
   for mode in ['dark','light']:
    page=b.new_page(viewport={'width':1800 if width<700 else 1500,'height':1000},color_scheme=mode)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{args.port}/scripts/widget-counter-check/index.html?language={lang}&mode={mode}&width={width}')
    page.wait_for_function("document.querySelectorAll('[data-sp-counters]').length === 24",timeout=30000)
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    details=page.evaluate("""() => [...document.querySelectorAll('.fixture-card')].map(card => {
      const blocks=[...card.querySelectorAll('.service-block')].map(el=>{
        const value=el.querySelector('.service-block-value'), label=el.querySelector('.service-block-label');
        const rect=el.getBoundingClientRect();
        // Measure the actual rendered line boxes, not the label element's minimum height.
        const textRects=dom=>{const r=document.createRange();r.selectNodeContents(dom);return [...r.getClientRects()].filter(a=>a.width>0 && a.height>0)};
        const visible=[...textRects(value),...textRects(label)];
        const textTop=Math.min(...visible.map(a=>a.top)),textBottom=Math.max(...visible.map(a=>a.bottom));
        const verticalOffset=visible.length ? (textTop+textBottom-rect.top-rect.bottom)/2 : 0;
        const lines=dom=>{const r=document.createRange();r.selectNodeContents(dom);return [...r.getClientRects()].filter(a=>a.width>0).map(a=>Math.round(a.top))};
        return {value:value.textContent,label:label.textContent,nowrapLines:new Set(lines(value)).size,
          labelLines:new Set(lines(label)).size,
          font:parseFloat(getComputedStyle(value).fontSize),
          labelFont:parseFloat(getComputedStyle(label).fontSize),
          align:getComputedStyle(value).textAlign,labelAlign:getComputedStyle(label).textAlign,
          verticalOffset:Math.round(verticalOffset*100)/100,width:Math.round(rect.width),overflow:(value.scrollWidth>value.clientWidth+1 || label.scrollWidth>label.clientWidth+1),
          numeric: /^[-+−]?\\d[\\d.,\\s]*%?$/.test(value.textContent)
        };
      });return {type:card.dataset.widget,blocks};
    })""")
    problems=[(d['type'],x) for d in details for x in d['blocks'] if abs(x['verticalOffset'])>2 or x['overflow'] or x['align']!='center' or x['labelAlign']!='center' or (x['numeric'] and x['nowrapLines']!=1) or (width>=335 and x['label'] in ['Przefiltrowane','Niedziałające','Zaakceptowane','Udostępnianie'] and x['labelLines']!=1)]
    results.append({'width':width,'lang':lang,'mode':mode,'cards':len(details),'problems':problems,'errors':errors})
    if width==335:
      png=page.screenshot(full_page=True,animations='disabled')
      Image.open(BytesIO(png)).convert('RGB').save(out/f'counters-{lang}-{mode}.webp',quality=88)
    page.close()
 b.close()
(out/'results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
print(f"{len(results)} scenes, {sum(x['cards'] for x in results)} widget grids")
assert all(not x["problems"] and not x["errors"] for x in results), "See results.json"
server.terminate()

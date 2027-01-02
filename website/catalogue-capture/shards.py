"""Resumable native catalogue fixture capture; run from any checkout of the selected branch."""
import argparse
import json
import os
import subprocess
from pathlib import Path

root=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--out",type=Path,required=True)
parser.add_argument("--size",type=int,default=20)
parser.add_argument("--port",type=int,default=3985)
parser.add_argument("--view",choices=("standard","extended","both"),default="both")
args=parser.parse_args()
assert 1<=args.size<=40
ids=[w["type"] for w in json.loads((root/"website/catalogue-capture/fixtures.json").read_text())]
# The reviewed preparation contains every specialized/observed extended catalogue type.
# The manifest generator checks this against the actual capabilities reported by native components.
index=json.loads((root/"docs/gallery-prep/index.json").read_text())
extended=({k.split("/")[0] for k in index["preferred"] if "/spdpage/expanded/" in k}&set(ids))|{"battlenet","dozzle","gog","nintendo","psn","retroachievements","riot","rustdesk","steam","wargaming","xbox"}
source=subprocess.check_output(["git","rev-parse","HEAD"],cwd=root,text=True).strip()
base=args.out.resolve();base.mkdir(exist_ok=True,parents=True)
failures=[]
for view,types in [("extended",sorted(extended)),("standard",ids)]:
    if args.view not in ("both",view):continue
    for n in range(0,len(types),args.size):
        part=types[n:n+args.size];d=base/f"{view}-{n//args.size:02d}"
        cap=d/"capture.json"
        if cap.exists():
            x=json.loads(cap.read_text())
            if x["source"]==source and len(x["captures"])==len(part)*4 and not x["errors"] and not x["unknown"]:continue
        d.mkdir(exist_ok=True)
        print("START",view,n//args.size,len(part),flush=True)
        with (d/"run.log").open("w") as log:
            rc=subprocess.call(["python","-u","website/catalogue-capture/capture.py","--out",str(d),"--view",view,"--types",",".join(part),"--port",str(args.port)],cwd=root,stdout=log,stderr=subprocess.STDOUT,env=os.environ)
        print("END",view,n//args.size,rc,flush=True)
        if rc:failures.append(d.name)
if failures:raise SystemExit(f"Retry failed shards: {failures}")
print("SHARDS DONE",flush=True)

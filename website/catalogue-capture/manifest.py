"""Promote verified native fixture captures to the documentation catalogue.
Pass complete capture directories, with later directories replacing exactly matching variants.
"""
from pathlib import Path
import argparse, json, re, hashlib, shutil
import subprocess
from collections import defaultdict

root=Path(__file__).resolve().parents[2]
options=json.loads((root/"src/spdpage/widget-options.json").read_text())
kinds=(root/"src/spdpage/extended/kinds.js").read_text()
# Release capabilities are taken from the actual checked-out runtime, not prep captures.
def types_from(label):
    m=re.search(r"(?:export )?const "+label+r" = \[([\s\S]*?)\];",kinds)
    assert m, label
    return set(re.findall(r'"([^"]+)"',m.group(1)))
extended=(types_from("extendedTypes")|types_from("withLists")) & set(options)
sha=subprocess.check_output(["git","rev-parse","HEAD"],cwd=root,text=True).strip()
p=argparse.ArgumentParser(description=__doc__);p.add_argument("captures",nargs="+",type=Path);args=p.parse_args()
out=root/"docs/widget-catalogue-images";out.mkdir(parents=True,exist_ok=True)
images={}
capabilities={}
excluded=[]
for directory in args.captures:
    capture=json.loads((directory/"capture.json").read_text())
    assert capture["source"]==sha and capture["fixture"] and not capture["errors"], directory
    # A failed, explicitly attributable widget is never promoted from that run.
    # All its variants must be supplied by a separate successful capture.
    names={v["title"]:k for k,v in options.items()}
    failed=set()
    for failure in capture["unknown"]:
        assert isinstance(failure,list) and len(failure)==2 and failure[0] in names, (directory,failure)
        failed.add(names[failure[0]])
        excluded.append({"widget":names[failure[0]],"view":capture["view"],"endpoint":failure[1],"reason":"fixture route absent; rerendered separately"})
    for shot in capture["captures"]:
        match=re.fullmatch(r"(.+)-(en|pl)-(dark|light)\.webp",shot["file"])
        assert match,shot["file"]
        id,language,scheme=match.groups()
        if id not in options or id in failed:continue
        view=capture["view"]
        assert view in ("standard","extended")
        if "extendedSupported" in shot:
            if id in capabilities:assert capabilities[id]==shot["extendedSupported"],id
            capabilities[id]=shot["extendedSupported"]
            assert view=="standard" or shot["extendedSupported"],id
        file=directory/shot["file"]
        assert hashlib.sha256(file.read_bytes()).hexdigest()==shot["sha256"]
        name=f"{id}-{view}-{language}-{scheme}.webp"
        images[id,view,language,scheme]=(file,{"file":name,"width":shot["size"][0],"height":shot["size"][1],"sha256":shot["sha256"]},shot["icon"],shot["text"])
if capabilities:
    assert set(capabilities)==set(options), "All types must report actual runtime capabilities"
    extended={id for id,supported in capabilities.items() if supported}
expected={(id,view,l,s) for id in options for view in (["standard","extended"] if id in extended else ["standard"]) for l in ("en","pl") for s in ("dark","light")}
assert set(images)==expected,(sorted(expected-set(images)),sorted(set(images)-expected))
rows=[]
for id in sorted(options):
    views={}
    icon=None
    for view in ("standard","extended") if id in extended else ("standard",):
        variants={}
        for language in ("en","pl"):
            variants[language]={}
            for scheme in ("dark","light"):
                file,metadata,observed_icon,content=images[id,view,language,scheme]
                assert not re.search(r"API Error|Błąd API|NaN|undefined|Fixture not defined|\b(?:wargaming|battlenet)\.(?:plays|online)\b",content),(id,content)
                shutil.copyfile(file,out/metadata["file"])
                variants[language][scheme]=metadata
                if icon is None:icon=observed_icon
                assert icon==observed_icon,(id,icon,observed_icon)
        views[view]=variants
    rows.append({"type":id,"icon":icon,"views":views})
(out/"manifest.json").write_text(json.dumps({"schema":1,"source":sha,"fixture":True,"excluded":excluded,"widgets":rows},ensure_ascii=False,indent=2)+"\n")
print(f"{len(rows)} widgets; {len(expected)} actual native images ({len(extended)} extended widgets)")

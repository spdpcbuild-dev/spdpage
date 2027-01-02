"""Generate the shared documentation and site catalogue from this branch's verified image manifest.
Run only after capturing the current branch; no requests to actual services.
"""
from pathlib import Path
import argparse, hashlib, json, re

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
GALLERY = DOCS / "widget-catalogue-images"
OPTIONS = json.loads((ROOT / "src/spdpage/widget-options.json").read_text())
GROUPS = json.loads((ROOT / "src/spdpage/widget-categories.json").read_text())
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
LANG = {"en": ["Monitoring","Network and DNS","Containers and servers","Backup and disks","Media","Downloads","Gaming","Smart home","Productivity","Finance","Other"],
        "pl": ["Monitoring","Sieć i DNS","Kontenery i serwery","Backup i dyski","Multimedia","Pobieranie","Gaming","Smart Home","Produktywność","Finanse","Inne"]}
LOCALES = {l: json.loads((ROOT / f"public/locales/{l}/common.json").read_text()) for l in LANG}
# Capture metadata is the provenance record, not a second hand-maintained list.
manifest = json.loads((GALLERY / "manifest.json").read_text())
entries = {e["type"]:e for e in manifest["widgets"]}
assert set(entries) == set(OPTIONS) == set(t for v in GROUPS.values() for t in v)
assert len([t for v in GROUPS.values() for t in v]) == len(OPTIONS)
def desc(id,language):
    # Preserve the detailed native SPDpage integration descriptions when they exist.
    source = (DOCS / ("added-widgets/README" + (".pl" if language=="pl" else "") + ".md")).read_text()
    m = re.search(r"^\| \[([^\]]+)\]\("+re.escape(id)+r"(?:\.pl)?\.md\)\s*\|([^|]+)\|([^|]+)\|",source,re.M)
    if m: return m.group(3).strip()
    fields = OPTIONS[id].get("fields",[])
    labels = LOCALES[language].get(id,{})
    translated = [labels.get(f) for f in fields]
    translated = [s for s in translated if isinstance(s,str) and s]
    if translated:return ", ".join(translated[:8])
    return ("Konfigurowalny widget usługi" if language=="pl" else "Configurable service widget")
catalogue={"schema":1,"version":VERSION,"data":"synthetic-fixtures","categories":[]}
for index,(group,ids) in enumerate(GROUPS.items()):
    category={"id":group,"title":{l:LANG[l][index] for l in LANG},"widgets":[]}
    for id in sorted(ids,key=lambda x: OPTIONS[x]["title"].casefold()):
        e=entries[id]
        for view,variants in e["views"].items():
            for language in LANG:
                for scheme in ("dark","light"):
                    filename=variants[language][scheme]["file"]
                    path=GALLERY/filename
                    assert path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==variants[language][scheme]["sha256"],filename
        assert "standard" in e["views"],id
        category["widgets"].append({"id":id,"name":OPTIONS[id]["title"],"about":{l:desc(id,l) for l in LANG},"page":OPTIONS[id]["page"],"views":e["views"],"icon":e["icon"]})
    catalogue["categories"].append(category)
def markdown(l):
    other="pl" if l=="en" else "en"
    lines=["[English](widget-catalogue.md) | [Polski](widget-catalogue.pl.md)","","# "+("Widget catalogue" if l=="en" else "Katalog widgetów"),"",
           ("This catalogue and the product finder use the same release metadata and authentic fixture-backed native UI screenshots. All data are synthetic. Version: " if l=="en" else "Katalog i wyszukiwarka produktu korzystają z tych samych danych wydania i rzeczywistych zrzutów natywnego GUI z danymi testowymi. Dane są fikcyjne. Wersja: ")+VERSION,""]
    for cat in catalogue["categories"]:
        lines += ["## "+cat["title"][l]+" <!--category-id:"+cat["id"]+"-->","","| "+("Widget | Details | Standard | Extended" if l=="en" else "Widget | Dane | Standardowy | Rozszerzony")+" |","| --- | --- | --- | --- |"]
        for item in cat["widgets"]:
            def pic(v):
                if v not in item["views"]:return "—"
                shot=item["views"][v][l]["dark"]["file"]
                return f'<img src="widget-catalogue-images/{shot}" alt="{item["name"]}" width="360">'
            lines.append(f'| {item["name"]} <!--widget-id:{item["id"]}--> | {item["about"][l].replace("|","/")} | {pic("standard")} | {pic("extended")} |')
        lines.append("")
    return "\n".join(lines)+"\n"
output={DOCS/"widget-catalogue.json":json.dumps(catalogue,ensure_ascii=False,indent=2)+"\n", DOCS/"widget-catalogue.md":markdown("en"),DOCS/"widget-catalogue.pl.md":markdown("pl")}
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("--check",action="store_true");args=parser.parse_args()
for path,text in output.items():
    if args.check:
        if path.suffix==".json":assert path.read_text()==text,f"Outdated generated image metadata: {path.name}"
        else: assert path.exists(), f"Missing documentation catalogue: {path.name}"
    else:path.write_text(text)
print(f"{len(OPTIONS)} widget catalogue entries, version {VERSION}")

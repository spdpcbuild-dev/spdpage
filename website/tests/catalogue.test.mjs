import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

import { documentedCatalogueGroups, loadCatalogue, loadHomepageComparisons } from "../catalogue.mjs";

const root = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const version = JSON.parse(readFileSync(join(root, "package.json"))).version;

test("catalogue exactly matches the current release and the two documented tables",()=>{
  const catalog=loadCatalogue(root,version);
  const expected=Object.keys(JSON.parse(readFileSync(join(root,"src/spdpage/widget-options.json")))).length;
  const extended=catalog.categories.flatMap(g=>g.widgets).filter(w=>w.views.extended).length;
  for(const lang of ["en","pl"]){
    const groups=documentedCatalogueGroups(root,catalog,lang);
    const items=groups.flatMap(g=>g.items);
    assert.equal(items.length,expected);
    assert.equal(items.filter(w=>w.views.extended).length,extended);
    assert.equal(items.find(w=>w.id==="netdata").views.standard[lang].dark.file,`netdata-standard-${lang}-dark.webp`);
    assert.equal(items.find(w=>w.id==="hbm").icon,"hbm.svg");
  }
  assert.throws(()=>loadCatalogue(root,"0.0.0"),/version/);
});
test("editing the documentation table changes finder text without changing site code",()=>{
  const catalog=loadCatalogue(root,version);
  const tmp=mkdtempSync(join(tmpdir(),"widget-catalogue-test-"));
  try{
    mkdirSync(join(tmp,"docs"));
    const original=readFileSync(join(root,"docs/widget-catalogue.md"),"utf8");
    const updated=original.replace(/(<!--widget-id:netdata-->\s*\|\s*)[^|]+(\|)/,"$1Unique revised monitoring description $2");
    assert.notEqual(updated,original);
    writeFileSync(join(tmp,"docs/widget-catalogue.md"),updated);
    const record=documentedCatalogueGroups(tmp,catalog,"en").flatMap(g=>g.items).find(w=>w.id==="netdata");
    assert.match(record.about,/Unique revised monitoring description/);
    writeFileSync(join(tmp,"docs/widget-catalogue.md"),updated.split("\n").filter(l=>!l.includes("widget-id:netdata")).join("\n"));
    assert.throws(()=>documentedCatalogueGroups(tmp,catalog,"en"),/incomplete/);
  }finally{rmSync(tmp,{recursive:true,force:true});}
});

test("Homepage comparisons use complete verified fixture pairs for real catalogue widgets",()=>{
  const catalog=loadCatalogue(root,version);
  const comparisons=loadHomepageComparisons(root,catalog);
  assert.ok(comparisons.checkmk);
  assert.equal(comparisons.hbm,undefined);
  assert.equal(Object.keys(comparisons.checkmk.en).length,2);
  assert.equal(Object.keys(comparisons.checkmk.pl).length,2);
  assert.ok(Object.keys(comparisons).length>100);
});

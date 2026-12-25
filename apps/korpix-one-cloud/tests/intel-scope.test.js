import test from "node:test";
import assert from "node:assert/strict";
import {intel} from "../src/intel.js";
const req=p=>new Request("https://example.com/api/v1/intel/"+p);
test("public statistics scope excludes test sources in every count",async()=>{
 let sql;
 const DB={prepare(q){sql=q;return {first:async()=>({total_ads:100,total_sources:1,total_evidence:0,total_threats:0})}}};
 const r=await intel(req("stats"),{DB});
 assert.equal(r.status,200);
 assert.equal((sql.match(/source_type <> 'test'/g)||[]).length,4);
 assert.match(sql,/kti_evidence e JOIN kti_ads a ON a.id=e.ad_id/);
 assert.match(sql,/kti_threats t JOIN kti_sources s ON s.id=t.source_id/);
 const j=await r.json();assert.equal(j.total_ads,100);assert.equal(j.scope,"non_test_sources");
});
test("public sources query excludes test sources",async()=>{
 let sql;const DB={prepare(q){sql=q;return {all:async()=>({results:[]})}}};
 const r=await intel(req("sources"),{DB});assert.equal(r.status,200);
 assert.match(sql,/WHERE source_type <> 'test'/);
});
test("public statistics fail closed when database unavailable",async()=>{
 assert.equal((await intel(req("stats"),{})).status,503);
 assert.equal((await intel(req("stats"),{DB:{prepare(){throw Error("database")}}})).status,503);
});

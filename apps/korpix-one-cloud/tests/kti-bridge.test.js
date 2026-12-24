import test from "node:test";
import assert from "node:assert/strict";
import {bridgeAdmin} from "../src/kti-bridge.js";
import {admin} from "../src/admin.js";
const report="11111111-1111-4111-8111-111111111111",fraud="22222222-2222-4222-8222-222222222222",ad="google:AR1:CR2";
const url="https://example.com/api/v1/admin/integration/"+report;
const token="test-only-token-01234567890123456789";
const payload={fraud_result_id:fraud,ad_id:ad};
function req(method="POST",body=payload,origin="https://example.com",auth=token){return new Request(url,{method,headers:{Origin:origin,Authorization:"Bearer "+auth},...(["GET","HEAD"].includes(method)?{}:{body:JSON.stringify(body)})})}
function fixture({status="reviewed",source=true,advertisement=true,exists=true}={}){
 let row=null,writes=0;
 const DB={prepare(sql){return {bind(...args){return {
 async first(){
 if(sql.startsWith("SELECT id,status FROM ktc_reports"))return exists?{id:report,status}:null;
 if(sql.startsWith("SELECT f.id FROM"))return source&&args[0]===fraud&&args[1]===report?{id:fraud}:null;
 if(sql.startsWith("SELECT id FROM kti_ads"))return advertisement&&args[0]===ad?{id:ad}:null;
 if(sql.startsWith("SELECT id,report_id,fraud_result_id"))return row;
 throw Error("Unexpected read: "+sql);
 },
 async all(){assert.match(sql,/FROM kti_integration_links/);return {results:row?[row]:[]}},
 async run(){if(sql.startsWith("INSERT INTO kti_integration_withdrawals")){assert.match(sql,/verification_status=\x27pending\x27/);if(!row||row.id!==args[1]||row.report_id!==args[2]||row.verification_status!=="pending")return {meta:{changes:0}};row.verification_status="revoked";writes++;return {meta:{changes:1}}}assert.match(sql,/^INSERT INTO kti_integration_links/);assert.match(sql,/ON CONFLICT/);if(row)return {meta:{changes:0}};writes++;row={id:args[0],report_id:args[4],fraud_result_id:args[1],ad_id:args[2],policy_version:args[3],verification_status:"pending"};return {meta:{changes:1}}}
 }}}}};
 return {DB,KTI_ADMIN_TOKEN:token,writes:()=>writes};
}
test("authenticated route creates pending candidate, no public mutation",async()=>{const env=fixture();const r=await admin(req(),env);assert.equal(r.status,201);const j=await r.json();assert.equal(j.link.verification_status,"pending");assert.equal(j.identity_verified,false);assert.equal(j.public_signal_changed,false);assert.equal(env.writes(),1)});
test("duplicate returns same link without second write",async()=>{const env=fixture();const a=await (await bridgeAdmin(req(),env,report)).json();const r=await bridgeAdmin(req(),env,report);assert.equal(r.status,200);const b=await r.json();assert.equal(b.duplicate,true);assert.equal(a.link.id,b.link.id);assert.equal(env.writes(),1)});
test("GET reads without writing",async()=>{const env=fixture();const r=await bridgeAdmin(req("GET"),env,report);assert.equal(r.status,200);assert.deepEqual((await r.json()).links,[]);assert.equal(env.writes(),0)});
for(const [name,opts,code] of [["missing report",{exists:false},404],["rejected report",{status:"rejected"},409],["source chain mismatch",{source:false},409],["missing advertisement",{advertisement:false},404]])test(name,async()=>{const env=fixture(opts);assert.equal((await bridgeAdmin(req(),env,report)).status,code);assert.equal(env.writes(),0)});
test("cross origin blocked",async()=>{const env=fixture();assert.equal((await bridgeAdmin(req("POST",payload,"https://other.example"),env,report)).status,403);assert.equal(env.writes(),0)});
test("unauthorized route blocked",async()=>{const env=fixture();assert.equal((await admin(req("POST",payload,"https://example.com","wrong"),env)).status,401);assert.equal(env.writes(),0)});
test("client cannot supply verified status",async()=>{const env=fixture();assert.equal((await bridgeAdmin(req("POST",{...payload,verification_status:"verified"}),env,report)).status,400);assert.equal(env.writes(),0)});
test("oversized body blocked",async()=>{const env=fixture();assert.equal((await bridgeAdmin(req("POST",{...payload,ad_id:"x".repeat(5000)}),env,report)).status,400);assert.equal(env.writes(),0)});
test("unsupported method blocked",async()=>{assert.equal((await bridgeAdmin(req("DELETE"),fixture(),report)).status,405)});

test("withdrawal is terminal and duplicate registration preserves revoked state",async()=>{const env=fixture();const {link}=await (await admin(req(),env)).json();const body={link_id:link.id,reason:"incorrect test association"};const r=await admin(req("PATCH",body),env);assert.equal(r.status,200);assert.deepEqual(await r.json(),{status:"revoked",public_signal_changed:false});assert.equal((await admin(req("PATCH",body),env)).status,409);const again=await (await admin(req(),env)).json();assert.equal(again.duplicate,true);assert.equal(again.link.verification_status,"revoked");assert.equal(env.writes(),2)});
test("withdrawal rejects invalid reason, foreign origin, unauthorized and unknown link",async()=>{const env=fixture();const {link}=await (await admin(req(),env)).json();const body={link_id:link.id,reason:"incorrect association"};assert.equal((await admin(req("PATCH",{...body,reason:"x"}),env)).status,400);assert.equal((await admin(req("PATCH",body,"https://other.example"),env)).status,403);assert.equal((await admin(req("PATCH",body,"https://example.com","wrong"),env)).status,401);assert.equal((await admin(req("PATCH",{...body,link_id:fraud}),env)).status,409);assert.equal(env.writes(),1)});

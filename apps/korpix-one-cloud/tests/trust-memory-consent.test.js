import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import {scan} from '../src/scan.js';
const body={type:'text',content:'카카오톡 가입 주식 리딩방 원금 보장'};
function mock(row=null){
 const calls={reads:0,writes:0};
 const db={prepare(sql){return {bind(){return {async first(){calls.reads++;return row},async run(){calls.writes++;return {success:true}}}}}}};
 return {db,calls};
}
async function request(db,consent){
 const payload={...body};if(consent!==undefined)payload.save_assessment=consent;
 const r=await worker.fetch(new Request('https://example.com/api/v1/scan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),{DB:db});
 assert.equal(r.status,200);return r.json();
}
test('MISS without explicit boolean true never writes',async()=>{for(const consent of [undefined,false,null,'true',1]){const {db,calls}=mock();const r=await request(db,consent);assert.equal(r.trust_memory.status,'MISS');assert.equal(r.storage,'not_requested');assert.equal(calls.writes,0);assert.equal(calls.reads,1)}});
test('HIT without consent preserves original timestamp and never writes',async()=>{const f=await scan(body);const row={signal:f.signal,reasons_json:JSON.stringify(f.reasons),last_checked_at:new Date(Date.now()-1000).toISOString()};const {db,calls}=mock(row);const r=await request(db,false);assert.equal(r.trust_memory.status,'HIT');assert.equal(r.storage,'not_requested');assert.equal(r.checked_at,row.last_checked_at);assert.equal(calls.writes,0)});
test('expired cache without consent reanalyzes without writing',async()=>{const f=await scan(body);const {db,calls}=mock({signal:f.signal,reasons_json:JSON.stringify(f.reasons),last_checked_at:new Date(Date.now()-90000000).toISOString()});const r=await request(db,false);assert.equal(r.trust_memory.status,'MISS');assert.equal(r.storage,'not_requested');assert.equal(calls.writes,0)});
test('explicit consent on MISS writes once',async()=>{const {db,calls}=mock();const r=await request(db,true);assert.equal(r.storage,'saved');assert.equal(calls.writes,1)});
test('explicit consent on HIT does not extend cache freshness',async()=>{const f=await scan(body);const row={signal:f.signal,reasons_json:JSON.stringify(f.reasons),last_checked_at:new Date(Date.now()-1000).toISOString()};const {db,calls}=mock(row);const r=await request(db,true);assert.equal(r.trust_memory.status,'HIT');assert.equal(r.checked_at,row.last_checked_at);assert.equal(calls.writes,0)});

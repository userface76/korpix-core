import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import {scan} from '../src/scan.js';
const url='https://example.com/api/v1/trust-signal';
const risky={type:'text',content:'카카오톡 가입 주식 리딩방 원금 보장'};
function mock(row=null){const calls={reads:0,writes:0};return {calls,db:{prepare(sql){return {bind(){return {async first(){assert.match(sql,/^SELECT/);calls.reads++;return row},async run(){assert.match(sql,/^INSERT INTO kti_scan_assessments/);calls.writes++;return {success:true}}}}}}}}}
async function post(body,db){const response=await worker.fetch(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{DB:db});return {response,data:await response.json()}}
test('YELLOW response includes display defaults and no certification',async()=>{const {response,data}=await post(risky);assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');assert.equal(data.signal,'YELLOW');assert.equal(data.certified,false);assert.deepEqual(data.display,{color:'#FACC15',position:'rt',duration_ms:5000,size:'small'});assert.equal(data.memory,'MISS');assert.equal(data.scope,'input_only')});
test('GRAY response is white and not certified',async()=>{const {data}=await post({type:'text',content:'문화 공연 안내'});assert.equal(data.signal,'GRAY');assert.equal(data.display.color,'#FFFFFF');assert.equal(data.certified,false)});
test('URL input uses existing scan rules',async()=>{const {data}=await post({type:'url',content:'http://example.com/'});assert.equal(data.signal,'YELLOW');assert.ok(data.reasons.includes('UNENCRYPTED_URL'))});
test('cache HIT preserves timestamp and never writes even with consent',async()=>{const f=await scan(risky);const checked=new Date(Date.now()-1000).toISOString();for(const consent of [false,true]){const {db,calls}=mock({signal:f.signal,reasons_json:JSON.stringify(f.reasons),last_checked_at:checked});const {data}=await post({...risky,save_assessment:consent},db);assert.equal(data.memory,'HIT');assert.equal(data.checked_at,checked);assert.deepEqual(data.reasons,f.reasons);assert.equal(calls.writes,0)}});
test('MISS without explicit consent never writes',async()=>{for(const consent of [undefined,false,null,'true',1]){const {db,calls}=mock();const {data}=await post({...risky,save_assessment:consent},db);assert.equal(data.storage,'not_requested');assert.equal(calls.writes,0)}});
test('MISS with explicit consent saves once',async()=>{const {db,calls}=mock();const {data}=await post({...risky,save_assessment:true},db);assert.equal(data.storage,'saved');assert.equal(calls.writes,1)});
test('DB failure falls back to advisory analysis',async()=>{const {data}=await post({...risky,save_assessment:true},{prepare(){throw Error('offline')}});assert.equal(data.signal,'YELLOW');assert.equal(data.memory,'MISS');assert.equal(data.storage,'unavailable')});
test('invalid input returns 400 and white signal',async()=>{for(const body of [null,{type:'image',content:'x'},{type:'url',content:'javascript:alert(1)'},{type:'text',content:''}]){const {response,data}=await post(body);assert.equal(response.status,400);assert.equal(data.signal,'GRAY');assert.equal(data.certified,false)}});
test('malformed JSON returns 400',async()=>{const r=await worker.fetch(new Request(url,{method:'POST',body:'{'}),{});assert.equal(r.status,400);assert.equal((await r.json()).signal,'GRAY')});
test('oversized request returns 413',async()=>{const {response}=await post({type:'text',content:'x'.repeat(41000)});assert.equal(response.status,413)});
test('GET is rejected with 405',async()=>{const r=await worker.fetch(new Request(url),{});assert.equal(r.status,405)});
test('existing scan route remains available',async()=>{const r=await worker.fetch(new Request('https://example.com/api/v1/scan',{method:'POST',body:JSON.stringify(risky)}),{});assert.equal(r.status,200);assert.equal((await r.json()).signal,'YELLOW')});

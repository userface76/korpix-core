import test from 'node:test';
import assert from 'node:assert/strict';
import {scan} from '../src/scan.js';
import {lookupTrustMemory,MEMORY_TTL_MS} from '../src/trust-memory.js';
const body={type:'text',content:'카카오톡 가입 주식 리딩방 원금 보장'};
const fresh=await scan(body);
const key={fingerprint:fresh.fingerprint,type:body.type,policy_version:fresh.policy_version,engine_version:fresh.community_risk.version};
const now=Date.now();
const row={signal:fresh.signal,reasons_json:JSON.stringify(fresh.reasons),last_checked_at:new Date(now-1000).toISOString()};
function db(value,expected=key){return {prepare(sql){assert.match(sql,/WHERE fingerprint=\? AND input_type=\? AND policy_version=\? AND engine_version=\?/);return {bind(...args){return {async first(){return JSON.stringify(args)===JSON.stringify(Object.values(expected))?value:null}}}}}}}
test('fresh cache HIT preserves reasons and original timestamp',async()=>{const r=await scan(body,db(row));assert.equal(r.trust_memory.status,'HIT');assert.equal(r.signal,fresh.signal);assert.deepEqual(r.reasons,fresh.reasons);assert.equal(r.checked_at,row.last_checked_at);assert.equal(r.certified,false)});
test('missing cache MISS runs current rules',async()=>{const r=await scan(body,db(null));assert.equal(r.trust_memory.status,'MISS');assert.deepEqual(r.reasons,fresh.reasons)});
test('expired cache MISS at exact TTL',async()=>{assert.equal(await lookupTrustMemory(db({...row,last_checked_at:new Date(now-MEMORY_TTL_MS).toISOString()}),key,now),null)});
test('policy and engine version mismatches MISS',async()=>{for(const field of ['policy_version','engine_version'])assert.equal(await lookupTrustMemory(db(row),{...key,[field]:'old'},now),null)});
test('different fingerprint and type MISS',async()=>{for(const change of [{fingerprint:'a'.repeat(64)},{type:'url'}])assert.equal(await lookupTrustMemory(db(row),{...key,...change},now),null)});
test('invalid cached rows MISS',async()=>{for(const change of [{signal:'GREEN'},{signal:'RED'},{reasons_json:'bad'},{reasons_json:'[]'},{last_checked_at:new Date(now+1000).toISOString()}])assert.equal(await lookupTrustMemory(db({...row,...change}),key,now),null)});
test('database failure and missing binding fall back to fresh analysis',async()=>{for(const d of [undefined,{prepare(){throw Error('offline')}}]){const r=await scan(body,d);assert.equal(r.trust_memory.status,'MISS');assert.deepEqual(r.reasons,fresh.reasons)}});
test('valid GRAY cache HIT remains uncertified',async()=>{const b={type:'text',content:'문화 공연 안내'};const f=await scan(b);const r=await scan(b,db({...row,signal:'GRAY',reasons_json:'[]'},{...key,fingerprint:f.fingerprint}));assert.equal(r.trust_memory.status,'HIT');assert.equal(r.signal,'GRAY');assert.equal(r.certified,false)});

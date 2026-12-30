import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
async function scan(body){return worker.fetch(new Request('https://example.com/api/v1/scan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{});}
test('community text produces advisory yellow',async()=>{const r=await scan({type:'text',content:'카톡 가입 주식 리딩방'});assert.equal(r.status,200);const j=await r.json();assert.equal(j.signal,'YELLOW');assert.equal(j.certified,false);assert.ok(j.reasons.includes('KTI-C001'));assert.equal(j.community_risk.public_signal_changed,false);});
test('community link produces advisory yellow',async()=>{const r=await scan({type:'url',content:'https://open.kakao.com/o/example'});assert.equal(r.status,200);const j=await r.json();assert.equal(j.signal,'YELLOW');assert.ok(j.reasons.includes('KTI-C-LINK'));});
test('ordinary text remains unknown',async()=>{const j=await (await scan({type:'text',content:'커피 할인'})).json();assert.equal(j.signal,'GRAY');assert.equal(j.certified,false);});
test('invalid input rejected',async()=>{assert.equal((await scan({type:'url',content:'javascript:alert(1)'})).status,400);});

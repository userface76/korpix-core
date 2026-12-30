import test from 'node:test';
import assert from 'node:assert/strict';
import {assessCommunity} from '../src/community-risk.js';
test('Kakao investment recruitment is advisory yellow',()=>{const r=assessCommunity({text:'카톡 가입 주식 리딩방 원금 보장'});assert.equal(r.advisory_signal,'YELLOW');assert.ok(r.reason_codes.includes('KTI-C001'));assert.ok(r.reason_codes.includes('KTI-C003'));assert.equal(r.public_signal_changed,false)});
test('ordinary text remains unknown',()=>assert.equal(assessCommunity({text:'오늘의 커피 할인'}).advisory_signal,'GRAY'));
test('exact community host only',()=>{assert.equal(assessCommunity({url:'https://open.kakao.com/o/example'}).advisory_signal,'YELLOW');assert.equal(assessCommunity({url:'https://open.kakao.com.example.org/o/example'}).advisory_signal,'GRAY')});
test('bounded input',()=>assert.throws(()=>assessCommunity({text:'a'.repeat(20001)})));

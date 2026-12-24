import test from "node:test";import assert from "node:assert/strict";import {analyzeFraud} from "../src/fraud-pattern.js";
test("compound Korean risk signals",()=>{const r=analyzeFraud("현금 보상 카카오페이 연결 100원 가입 이후 9,900원 정기결제 출금 불가");assert.equal(r.score,85);assert.equal(r.review_priority,"high");assert.equal(r.public_signal_changed,false)});
test("ordinary advertisement is not certified safe",()=>{const r=analyzeFraud("오늘 신선한 사과 할인 판매");assert.equal(r.score,0);assert.equal(r.review_priority,"insufficient_evidence")});
test("single subscription is low priority",()=>assert.equal(analyzeFraud("정기결제 안내").review_priority,"low"));
test("external evidence codes never inferred from text",()=>{const r=analyzeFraud("광고 불일치 반복 피해 출금 불가");assert.ok(r.matches.every(m=>!["KTI-R007","KTI-R008"].includes(m.code)))});
test("bounded input",()=>assert.throws(()=>analyzeFraud("a".repeat(20001)),TypeError));
test("score capped",()=>assert.equal(analyzeFraud("현금 보상 카카오페이 연결 100원 가입 이후 9,900원 정기결제 출금 불가 추가 결제").score,100));

import test from "node:test";
import assert from "node:assert/strict";
import {normalizeAd,authorized} from "../src/collector.js";
const ad={source_id:"KTI-S001",source_reference:"https://example.com/ad",advertiser:"Example",content_type:"text",ad_text:"test fixture",permission_confirmed:true};
test("stable fingerprint across source references",async()=>{assert.equal((await normalizeAd(ad)).fingerprint,(await normalizeAd({...ad,source_reference:"https://example.com/other"})).fingerprint)});
test("permission and URL validation",async()=>{await assert.rejects(normalizeAd({...ad,permission_confirmed:false}));await assert.rejects(normalizeAd({...ad,source_reference:"javascript:alert(1)"}))});
test("admin fails closed",async()=>{const token="x".repeat(40),r=new Request("https://example.com",{headers:{Authorization:"Bearer "+token}});assert.equal(await authorized(r,{}),false);assert.equal(await authorized(r,{KTI_ADMIN_TOKEN:token}),true);assert.equal(await authorized(r,{KTI_ADMIN_TOKEN:"y".repeat(40)}),false)});

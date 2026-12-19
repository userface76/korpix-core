import test from "node:test";
import assert from "node:assert/strict";
import {scan} from "../src/scan.js";
test("unknown URL never green",async()=>{const r=await scan({type:"url",content:"https://example.com"});assert.equal(r.signal,"GRAY");assert.equal(r.certified,false)});
test("financial claim caution",async()=>assert.equal((await scan({type:"text",content:"원금 보장"})).signal,"YELLOW"));
test("reject unsupported schemes",async()=>assert.rejects(scan({type:"url",content:"file:///etc/passwd"})));
test("stable fingerprint",async()=>{const b={type:"text",content:"sample"};assert.equal((await scan(b)).fingerprint,(await scan(b)).fingerprint)});

import test from "node:test";
import assert from "node:assert/strict";
import {imageType,uploadToken,validToken,evidence} from "../src/evidence.js";
test("image signatures reject text and truncated PNG",()=>{assert.equal(imageType(new TextEncoder().encode("<html>bad</html>")),null);assert.equal(imageType(Uint8Array.of(137,80,78,71,13,10,26,10)),null);const b=new Uint8Array(33);b.set([137,80,78,71,13,10,26,10]);assert.equal(imageType(b),"image/png")});
test("token bound to report and expiry",async()=>{const s="x".repeat(32),now=Date.now(),t=await uploadToken(s,"a",now+60000);assert.equal(await validToken(s,"a",t,now),true);assert.equal(await validToken(s,"b",t,now),false);assert.equal(await validToken(s,"a",t,now+60001),false)});
test("missing bindings fail closed",async()=>{const r=await evidence(new Request("https://example.com/api/v1/evidence/upload",{method:"POST"}),{});assert.equal(r.status,503)});

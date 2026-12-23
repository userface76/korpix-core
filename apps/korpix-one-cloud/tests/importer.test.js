import test from "node:test";
import assert from "node:assert/strict";
import {parseCSV} from "../src/csv.js";
import {normalizeGoogle,importCSV} from "../src/importer.js";
test("CSV quoted commas, escaped quotes and CRLF",()=>assert.deepEqual(parseCSV('a,b\r\n"x,y","a""b"\r\n'),[{a:"x,y",b:'a"b'}]));
test("reject malformed CSV",()=>assert.throws(()=>parseCSV('a,b\n"x')));
test("stable identity and strict source",async()=>{const r={advertiser_id:"AR123",creative_id:"CR456",creative_page_url:"https://adstransparency.google.com/advertiser/AR123/creative/CR456",ad_format_type:"TEXT"};const a=await normalizeGoogle(r);assert.equal(a.fingerprint.length,64);assert.equal(a.fingerprint,(await normalizeGoogle({...r,advertiser_disclosed_name:"new"})).fingerprint);await assert.rejects(normalizeGoogle({...r,creative_page_url:"https://example.com"}));});
test("unauthorized import fails closed",async()=>assert.equal((await importCSV(new Request("https://example.com",{method:"POST"}),{})).status,401));

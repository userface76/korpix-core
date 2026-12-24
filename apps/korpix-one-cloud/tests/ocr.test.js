import test from "node:test";import assert from "node:assert/strict";import {validOCR,ocr} from "../src/ocr.js";
const b={text:"가입비 100원",confidence:90,sha256:"a".repeat(64)};
test("valid OCR input",()=>assert.equal(validOCR(b),true));
test("invalid OCR inputs",()=>{for(const x of [{text:""},{confidence:101},{sha256:"bad"},{text:"a".repeat(20001)}])assert.equal(validOCR({...b,...x}),false)});
test("cross origin write denied",async()=>assert.equal((await ocr(new Request("https://example.com",{method:"POST"}),{},"x")).status,403));

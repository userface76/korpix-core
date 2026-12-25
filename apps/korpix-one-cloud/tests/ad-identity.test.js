import test from "node:test";
import assert from "node:assert/strict";
import {parseAdIdentity,lookupAdIdentity} from "../src/ad-identity.js";
const url="https://adstransparency.google.com/advertiser/AR123/creative/CR456";
test("canonical identity ignores query and fragment",()=>assert.deepEqual(parseAdIdentity(url+"/?region=KR#x"),{id:"google:AR123:CR456",reference:url}));
test("rejects unsupported or deceptive URLs",()=>{for(const x of [null,"http://"+url.slice(8),url.replace(".com/",".com.evil/"),url.replace("https://","https://user@"),url+"/extra",url.replace("CR456","CRabc"),"https://example.com"])assert.equal(parseAdIdentity(x),null)});
test("exact lookup binds both identifiers and excludes tests without certifying",async()=>{const row={id:"google:AR123:CR456",source_reference:url,advertiser:"Example",content_type:"text"};const DB={prepare(q){assert.match(q,/source_type <> 'test'/);return {bind(...args){assert.deepEqual(args,[row.id,url]);return {first:async()=>row}}}}};const r=await lookupAdIdentity(url,DB);assert.equal(r.match,"exact_external_identity");assert.equal(r.signal,"GRAY");assert.equal(r.certified,false);assert.equal(r.content_verified,false)});
test("missing record stays unverified",async()=>{const r=await lookupAdIdentity(url,{prepare:()=>({bind:()=>({first:async()=>null})})});assert.equal(r.match,"not_found");assert.equal(r.signal,"GRAY")});
test("database failure and unsupported input stay unverified",async()=>{for(const r of [await lookupAdIdentity(url),await lookupAdIdentity(url,{prepare(){throw Error()}}),await lookupAdIdentity("https://example.com")]){assert.equal(r.signal,"GRAY");assert.equal(r.certified,false);assert.ok(["unavailable","unsupported_url"].includes(r.match))}});

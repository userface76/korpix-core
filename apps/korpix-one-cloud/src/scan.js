import {lookupTrustMemory} from "./trust-memory.js";
import {assessCommunity, VERSION} from "./community-risk.js";
import {digest} from "./policy.js";
export async function scan(body, db){
 if(!body||!["url","text"].includes(body.type)||typeof body.content!=="string"||!body.content.trim()||body.content.length>8000) throw new Error("Invalid input");
 const content=body.content.trim(); const reasons=[];
 if(body.type==="url"){
  let u;try{u=new URL(content)}catch{throw new Error("Invalid URL")}
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw new Error("Unsupported URL");
  if(u.protocol==="http:")reasons.push("UNENCRYPTED_URL");
  if(u.hostname.startsWith("xn--")||u.hostname.includes(".xn--"))reasons.push("PUNYCODE_REVIEW");
 }else if(/확정\s*수익|원금\s*보장|guaranteed\s+(profit|returns?)/i.test(content))reasons.push("FINANCIAL_CLAIM_REVIEW");
 const fingerprint=await digest(body.type+"\n"+content);
 const memory=await lookupTrustMemory(db,{fingerprint,type:body.type,policy_version:"0.1",engine_version:VERSION});
 const community=memory?{version:VERSION,advisory_signal:memory.reasons.some(r=>r.startsWith("KTI-C"))?"YELLOW":"GRAY",reason_codes:memory.reasons.filter(r=>r.startsWith("KTI-C")),provenance:"unverified_heuristic",public_signal_changed:false}:assessCommunity(body.type==="text"?{text:content}:{url:content.length<=2048?content:""});
 if(memory){reasons.splice(0,reasons.length,...memory.reasons)}else reasons.push(...community.reason_codes);
 return {community_risk:community,protocol:"KORPIX-TRUST-001",type:body.type,signal:reasons.length?"YELLOW":"GRAY",certified:false,risk_status:reasons.length?"suspected":"unknown",fingerprint,reasons,scope:"input_only",unverified:["ADVERTISER_IDENTITY","EXTERNAL_EVIDENCE","DESTINATION_CONTENT"],policy_version:"0.1",checked_at:memory?memory.checked_at:new Date().toISOString(),trust_memory:{status:memory?"HIT":"MISS",expires_at:memory?.expires_at??null}};
}

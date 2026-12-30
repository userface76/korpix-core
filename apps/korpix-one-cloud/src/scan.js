import {assessCommunity} from "./community-risk.js";
import {digest} from "./policy.js";
export async function scan(body){
 if(!body||!["url","text"].includes(body.type)||typeof body.content!=="string"||!body.content.trim()||body.content.length>8000) throw new Error("Invalid input");
 const content=body.content.trim(); const reasons=[];
 if(body.type==="url"){
  let u;try{u=new URL(content)}catch{throw new Error("Invalid URL")}
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw new Error("Unsupported URL");
  if(u.protocol==="http:")reasons.push("UNENCRYPTED_URL");
  if(u.hostname.startsWith("xn--")||u.hostname.includes(".xn--"))reasons.push("PUNYCODE_REVIEW");
 }else if(/확정\s*수익|원금\s*보장|guaranteed\s+(profit|returns?)/i.test(content))reasons.push("FINANCIAL_CLAIM_REVIEW");
 const community=assessCommunity(body.type==="text"?{text:content}:{url:content.length<=2048?content:""});
 reasons.push(...community.reason_codes);
 return {community_risk:community,protocol:"KORPIX-TRUST-001",type:body.type,signal:reasons.length?"YELLOW":"GRAY",certified:false,risk_status:reasons.length?"suspected":"unknown",fingerprint:await digest(body.type+"\n"+content),reasons,scope:"input_only",unverified:["ADVERTISER_IDENTITY","EXTERNAL_EVIDENCE","DESTINATION_CONTENT"],policy_version:"0.1",checked_at:new Date().toISOString()};
}

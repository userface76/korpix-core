export function evaluate(sample) {
 const cases = {normal:["GREEN","DEMO_CHECKS_PASSED"],review:["YELLOW","DEMO_REVIEW_REQUIRED"],risk:["RED","DEMO_RISK_CONFIRMED"]};
 return Object.hasOwn(cases,sample)?cases[sample]:["GRAY","UNVERIFIED"];
}
export async function digest(text){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,"0")).join("");}
export function signal(record,hash,now=Date.now()){
 if(!record||record.digest!==hash||now>=record.expires_at)return "GRAY";
 return evaluate(record.sample)[0];
}
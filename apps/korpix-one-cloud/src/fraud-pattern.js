import {RULES,RULE_VERSION} from "./fraud-rules.js";
export function analyzeFraud(text){
 if(typeof text!=="string"||text.length>20000)throw new TypeError("invalid analysis input");
 const normalized=text.normalize("NFKC").replace(/\s+/gu," ").trim();
 const matches=[];
 for(const rule of RULES){
  const evidence=rule.groups.map(pattern=>normalized.match(pattern)?.[0]);
  if(evidence.every(Boolean))matches.push({code:rule.code,weight:rule.weight,evidence});
 }
 const score=Math.min(100,matches.reduce((sum,m)=>sum+m.weight,0));
 return {version:RULE_VERSION,score,matches,review_priority:score>=70?"high":score>=30?"normal":matches.length?"low":"insufficient_evidence",provenance:"text_heuristic_unverified",public_signal_changed:false,requires_external_evidence:["KTI-R007","KTI-R008"]};
}

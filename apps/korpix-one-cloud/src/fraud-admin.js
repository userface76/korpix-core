import {analyzeFraud} from "./fraud-pattern.js";
import {RULE_VERSION} from "./fraud-rules.js";
const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function fraudAdmin(request,env,id){
 const method=request.method;
 if(!["GET","POST"].includes(method))return json({error:"method not allowed"},405);
 if(method==="POST"&&request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"same origin required"},403);
 const source=await env.DB.prepare("SELECT id,extracted_text FROM ktc_ocr_results WHERE id=?").bind(id).first();
 if(!source)return json({error:"OCR result not found"},404);
 const lookup=()=>env.DB.prepare("SELECT id,ocr_result_id,rule_version,score,review_priority,matches_json,provenance,created_at FROM ktc_fraud_results WHERE ocr_result_id=? AND rule_version=?").bind(id,RULE_VERSION).first();
 if(method==="POST"){
  const result=analyzeFraud(source.extracted_text);
  await env.DB.prepare("INSERT INTO ktc_fraud_results(id,ocr_result_id,rule_version,score,review_priority,matches_json) VALUES(?,?,?,?,?,?) ON CONFLICT(ocr_result_id,rule_version) DO NOTHING").bind(crypto.randomUUID(),id,result.version,result.score,result.review_priority,JSON.stringify(result.matches)).run();
 }
 const row=await lookup();
 return json({result:row?{...row,matches:JSON.parse(row.matches_json)}:null,public_signal_changed:false});
}

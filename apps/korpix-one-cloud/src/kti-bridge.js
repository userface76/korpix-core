// Candidate association only. No evidence promotion or public signal mutation.
export const BRIDGE_POLICY="bridge-0.1.0";
const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
async function read(request){
 const reader=request.body?.getReader();if(!reader)throw Error("missing body");
 const decoder=new TextDecoder("utf-8",{fatal:true});let n=0,s="";
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>4096){await reader.cancel();throw Error("body too large")}s+=decoder.decode(value,{stream:true})}
 return JSON.parse(s+decoder.decode());
}
export async function bridgeAdmin(request,env,reportId){
 const method=request.method;
 if(!uuid.test(reportId))return json({error:"invalid report ID"},400);
 if(!["GET","POST","PATCH"].includes(method))return json({error:"method not allowed"},405);
 if(method!=="GET"&&request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"same origin required"},403);
 const db=env.DB;
 const report=await db.prepare("SELECT id,status FROM ktc_reports WHERE id=?").bind(reportId).first();
 if(!report)return json({error:"report not found"},404);
 if(method==="GET"){
 const {results}=await db.prepare("SELECT l.id,l.report_id,l.fraud_result_id,l.ad_id,l.verification_status,l.policy_version,l.created_at,f.score,f.review_priority,a.advertiser FROM kti_integration_links l JOIN ktc_fraud_results f ON f.id=l.fraud_result_id JOIN kti_ads a ON a.id=l.ad_id WHERE l.report_id=? ORDER BY l.created_at DESC,l.id LIMIT 100").bind(reportId).all();
 return json({links:results,limit:100,public_signal_changed:false});
 }
 let b;try{b=await read(request)}catch{return json({error:"invalid or oversized JSON"},400)}
 if(method==="PATCH"){
 if(!b||typeof b.link_id!=="string"||!uuid.test(b.link_id)||typeof b.reason!=="string"||b.reason.trim().length<5||b.reason.length>1000||Object.keys(b).some(k=>!["link_id","reason"].includes(k)))return json({error:"invalid withdrawal"},400);
 const result=await db.prepare("INSERT INTO kti_integration_withdrawals(link_id,reason) SELECT id,? FROM kti_integration_links WHERE id=? AND report_id=? AND verification_status='pending' ON CONFLICT(link_id) DO NOTHING").bind(b.reason.trim(),b.link_id,reportId).run();
 if(!result.meta.changes)return json({error:"pending candidate not found"},409);
 return json({status:"revoked",public_signal_changed:false});
 }
 if(!b||typeof b.fraud_result_id!=="string"||!uuid.test(b.fraud_result_id)||typeof b.ad_id!=="string"||!b.ad_id.trim()||b.ad_id.length>128||Object.keys(b).some(k=>!["fraud_result_id","ad_id"].includes(k)))return json({error:"invalid candidate link"},400);
 if(report.status==="rejected")return json({error:"rejected report"},409);
 const source=await db.prepare("SELECT f.id FROM ktc_fraud_results f JOIN ktc_ocr_results o ON o.id=f.ocr_result_id JOIN ktc_evidence e ON e.id=o.evidence_id WHERE f.id=? AND e.report_id=? AND o.source_sha256=e.sha256").bind(b.fraud_result_id,reportId).first();
 if(!source)return json({error:"source chain mismatch"},409);
 const ad=await db.prepare("SELECT id FROM kti_ads WHERE id=?").bind(b.ad_id).first();
 if(!ad)return json({error:"ad not found"},404);
 const id=crypto.randomUUID();
 const inserted=await db.prepare("INSERT INTO kti_integration_links(id,report_id,fraud_result_id,ad_id,policy_version) SELECT ?,id,?,?,? FROM ktc_reports WHERE id=? AND status<>'rejected' ON CONFLICT(fraud_result_id,ad_id) DO NOTHING").bind(id,b.fraud_result_id,b.ad_id,BRIDGE_POLICY,reportId).run();
 const link=await db.prepare("SELECT id,report_id,fraud_result_id,ad_id,verification_status,policy_version,created_at FROM kti_integration_links WHERE fraud_result_id=? AND ad_id=? AND report_id=?").bind(b.fraud_result_id,b.ad_id,reportId).first();
 if(!link)return json({error:"candidate not saved"},409);
 return json({link,duplicate:!inserted.meta.changes,identity_verified:false,public_signal_changed:false},inserted.meta.changes?201:200);
}

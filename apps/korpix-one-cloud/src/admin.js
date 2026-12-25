import {bridgeAdmin} from "./kti-bridge.js";
import {fraudAdmin} from "./fraud-admin.js";
import {ocr} from "./ocr.js";
import {authorized} from "./collector.js";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const json=(v,s=200)=>Response.json(v,{status:s,headers});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export async function admin(request,env){
 if(!await authorized(request,env))return json({error:"administrator authorization required"},401);
 if(!env.DB)return json({error:"database unavailable"},503);
 const u=new URL(request.url),p=u.pathname,m=request.method;
 try{
 if(p==="/api/v1/admin/dashboard"&&m==="GET"){
 const row=await env.DB.prepare(`SELECT
 (SELECT COUNT(*) FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type<>'test') AS ads,
 (SELECT COUNT(*) FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type='test') AS test_ads,
 (SELECT COUNT(*) FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type<>'test' AND a.signal='GRAY') AS gray,
 (SELECT COUNT(*) FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type<>'test' AND a.signal='GREEN') AS green,
 (SELECT COUNT(*) FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type<>'test' AND a.signal='YELLOW') AS yellow,
 (SELECT COUNT(*) FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type<>'test' AND a.signal='RED') AS red,
 (SELECT COUNT(*) FROM ktc_reports) AS reports_all,
 (SELECT COUNT(*) FROM ktc_reports WHERE status='pending') AS reports_pending_all,
 (SELECT COUNT(*) FROM kti_integration_links WHERE verification_status='pending') AS links_pending_all,
 (SELECT COUNT(*) FROM kti_integration_withdrawals) AS withdrawals_all,
 (SELECT COUNT(*) FROM ktc_evidence) AS evidence_all`).first();
 return json({counts:row,scope:{ads:"non_test_sources",other_counts:"includes_test_data"},as_of:new Date().toISOString()});
 }
 if(p==="/api/v1/admin/ads"&&m==="GET"){
 const q=(u.searchParams.get("q")||"").trim();
 if(q.length<2||q.length>120)return json({error:"search requires 2 to 120 characters"},400);
 const {results}=await env.DB.prepare("SELECT id,advertiser,title,destination_url,source_reference FROM kti_ads WHERE id=? OR instr(lower(coalesce(advertiser,'')),?)>0 OR instr(lower(coalesce(title,'')),?)>0 OR instr(lower(coalesce(destination_url,'')),?)>0 ORDER BY id LIMIT 51").bind(q,q.toLowerCase(),q.toLowerCase(),q.toLowerCase()).all();
 return json({ads:results.slice(0,50),truncated:results.length>50});
 }
 if(p==="/api/v1/admin/reports"&&m==="GET"){
 const status=u.searchParams.get("status")||"pending",offset=Number(u.searchParams.get("offset")||0);
 if(!["pending","reviewed","rejected"].includes(status)||!Number.isSafeInteger(offset)||offset<0||offset>100000)return json({error:"invalid filter"},400);
 const {results}=await env.DB.prepare("SELECT id,target_url,description,category,status,created_at FROM ktc_reports WHERE status=? ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET ?").bind(status,offset).all();
 return json({reports:results.slice(0,50),next:results.length>50?offset+50:null});
 }
 const match=p.match(/^\/api\/v1\/admin\/reports\/([^/]+)$/);
 if(match&&uuid.test(match[1])){
 const id=match[1];
 if(m==="GET"){
 const report=await env.DB.prepare("SELECT id,target_url,description,category,status,created_at FROM ktc_reports WHERE id=?").bind(id).first();
 if(!report)return json({error:"not found"},404);
 const {results}=await env.DB.prepare("SELECT id,sha256,mime_type,size_bytes,verification_status FROM ktc_evidence WHERE report_id=? ORDER BY created_at LIMIT 5").bind(id).all();
 return json({report,evidence:results});
 }
 if(m==="PATCH"){
 if(request.headers.get("Origin")!==u.origin)return json({error:"same origin required"},403);
 const reader=request.body?.getReader();if(!reader)return json({error:"missing body"},400);
 let n=0,s="";const d=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>4096){await reader.cancel();return json({error:"body too large"},413)}s+=d.decode(value,{stream:true})}
 let b;try{b=JSON.parse(s+d.decode())}catch{return json({error:"invalid JSON"},400)}
 if(!b||!["reviewed","rejected"].includes(b.status)||typeof b.reason!=="string"||b.reason.trim().length<5||b.reason.length>1000)return json({error:"invalid review"},400);
 const audit=crypto.randomUUID();
 const results=await env.DB.batch([
 env.DB.prepare("INSERT INTO ktc_admin_reviews(id,report_id,previous_status,new_status,reason) SELECT ?,id,status,?,? FROM ktc_reports WHERE id=? AND status='pending'").bind(audit,b.status,b.reason.trim(),id),
 env.DB.prepare("UPDATE ktc_reports SET status=? WHERE id=? AND status='pending' AND EXISTS(SELECT 1 FROM ktc_admin_reviews WHERE id=?)").bind(b.status,id,audit)]);
 if(!results[1].meta.changes)return json({error:"report missing or already reviewed"},409);
 return json({status:b.status,public_signal_changed:false});
 }
 }
 const bridge=p.match(/^\/api\/v1\/admin\/integration\/([^/]+)$/);
 if(bridge&&uuid.test(bridge[1]))return await bridgeAdmin(request,env,bridge[1]);
 const fraud=p.match(/^\/api\/v1\/admin\/fraud\/([^/]+)$/);
 if(fraud&&uuid.test(fraud[1]))return await fraudAdmin(request,env,fraud[1]);
 const analysis=p.match(/^\/api\/v1\/admin\/ocr\/([^/]+)$/);
 if(analysis&&uuid.test(analysis[1]))return await ocr(request,env,analysis[1]);
 const image=p.match(/^\/api\/v1\/admin\/evidence\/([^/]+)$/);
 if(image&&uuid.test(image[1])&&m==="GET"){
 if(!env.EVIDENCE)return json({error:"storage unavailable"},503);
 const e=await env.DB.prepare("SELECT object_key,mime_type,sha256,size_bytes FROM ktc_evidence WHERE id=?").bind(image[1]).first();
 if(!e||!["image/jpeg","image/png","image/webp"].includes(e.mime_type))return json({error:"not found"},404);
 const obj=await env.EVIDENCE.get(e.object_key);if(!obj)return json({error:"not found"},404);
 if(obj.size!==e.size_bytes||obj.size>5242880)return json({error:"integrity mismatch"},409);
 const bytes=await obj.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
 if(hash!==e.sha256)return json({error:"integrity mismatch"},409);
 return new Response(bytes,{headers:{...headers,"Content-Type":e.mime_type,"Content-Security-Policy":"default-src 'none'; sandbox","Content-Disposition":"attachment"}});
 }
 return json({error:"not found"},404);
 }catch{return json({error:"admin operation unavailable"},503)}
}

import {trustSignal} from "./trust-signal.js";
import {saveAssessment} from "./scan-storage.js";
import {lookupAdIdentity} from "./ad-identity.js";
import {admin} from "./admin.js";
import {evidence} from "./evidence.js";
import {report} from "./report.js";
import {intel} from "./intel.js";
import {scan} from "./scan.js";
import {evaluate,digest,signal} from "./policy.js";
const samples={normal:"DEMO: 문화 공연 안내",review:"DEMO: 광고주 확인 필요",risk:"DEMO: 사칭 위험 사례"};
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname==="/api/v1/trust-signal")return trustSignal(request,env);
 if(url.pathname.startsWith("/api/v1/admin/"))return admin(request,env);
 if(url.pathname==="/api/v1/evidence/upload")return evidence(request,env);
 if(url.pathname==="/api/v1/report")return report(request,env);
 if(url.pathname.startsWith("/api/v1/intel/"))return intel(request,env);
 if(url.pathname==="/api/health"){
  let database="unbound";
  if(env.DB){try{await env.DB.prepare("SELECT id FROM demo_records LIMIT 1").first();database="ready"}catch{database="error"}}
  return json({version:"2.1.6",mode:"DEMO",database});
 }
 if(url.pathname==="/api/v1/scan"&&request.method==="POST"){
  try{
   const reader=request.body?.getReader(); if(!reader)return json({error:"missing body"},400);
   let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>40000){await reader.cancel();return json({error:"body too large"},413)}chunks.push(value)}
   const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
   const body=JSON.parse(new TextDecoder().decode(bytes));
   const result=await scan(body,env.DB);
   if(body.type==="url")result.ad_identity=await lookupAdIdentity(body.content.trim(),env.DB);
   result.storage=result.trust_memory.status==="HIT"?(body.save_assessment===true?"saved":"not_requested"):await saveAssessment(env.DB,result,body.save_assessment);
   return json(result);
  }catch{return json({error:"invalid scan input",signal:"GRAY"},400)}
 }
 if(url.pathname.startsWith("/api/demo/")&&request.method==="GET"){
  if(!env.DB)return json({signal:"GRAY",error:"database unavailable"},503);
  const id=url.pathname.slice("/api/demo/".length);
  try{
   const record=await env.DB.prepare("SELECT id,sample,digest,expires_at FROM demo_records WHERE id=?").bind(id).first();
   if(!record)return json({signal:"GRAY",mode:"DEMO"},404);
   return json({record,signal:signal(record,url.searchParams.get("digest")),mode:"DEMO",signed:false});
  }catch{return json({signal:"GRAY",error:"database unavailable"},503)}
 }
 if(url.pathname==="/api/demo"&&request.method==="POST"){
  let body;try{body=await request.json()}catch{return json({error:"invalid JSON"},400)}
  if(!body||!Object.hasOwn(samples,body.sample))return json({error:"unknown sample"},400);
  const sample=body.sample,text=samples[sample],hash=await digest(text);
  const record={id:crypto.randomUUID(),sample,digest:hash,expires_at:Date.now()+600000};
  if(env.DB){
   try{await env.DB.prepare("INSERT INTO demo_records(id,sample,digest,expires_at,created_at) VALUES(?,?,?,?,?)").bind(record.id,record.sample,record.digest,record.expires_at,Date.now()).run()}
   catch{return json({signal:"GRAY",error:"database unavailable"},503)}
  }
  return json({persisted:Boolean(env.DB),record,text,signal:signal(record,hash),reason:evaluate(sample)[1],mode:"DEMO",signed:false});
 }
 if(url.pathname.startsWith("/api/"))return json({error:"not found"},404);
 return env.ASSETS.fetch(request);
}};
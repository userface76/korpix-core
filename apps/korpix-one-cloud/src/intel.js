import {lookupAdIdentity} from "./ad-identity.js";
import {importCSV} from "./importer.js";
import {collect} from "./collector.js";
export async function intel(request,env){
 const path=new URL(request.url).pathname;
 const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
 if(["/api/v1/intel/collect","/api/v1/intel/evidence"].includes(path))return collect(request,env,path);
 if(path==="/api/v1/intel/import/csv")return importCSV(request,env);
 if(request.method!=="GET")return json({error:"method not allowed"},405);
 if(path==="/api/v1/intel/info")return json({name:"KORPIX Trust Intelligence",acronym:"KTI",motto:"Evidence Before Trust",target_ads:1000,mode:"manual_and_csv_collection"});
 if(path==="/api/v1/intel/identity"){
 const result=await lookupAdIdentity(new URL(request.url).searchParams.get("url"),env.DB);
 return json(result,result.match==="unavailable"?503:200);
 }
 if(!env.DB)return json({error:"database unavailable"},503);
 try{
 if(path==="/api/v1/intel/stats"){
 const row=await env.DB.prepare("SELECT (SELECT COUNT(*) FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type <> 'test') AS total_ads,(SELECT COUNT(*) FROM kti_sources WHERE source_type <> 'test') AS total_sources,(SELECT COUNT(*) FROM kti_evidence e JOIN kti_ads a ON a.id=e.ad_id JOIN kti_sources s ON s.id=a.source_id WHERE s.source_type <> 'test') AS total_evidence,(SELECT COUNT(*) FROM kti_threats t JOIN kti_sources s ON s.id=t.source_id WHERE s.source_type <> 'test') AS total_threats").first();
 return json({...row,target_ads:1000,scope:'non_test_sources'});
 }
 if(path==="/api/v1/intel/sources"){
 const {results}=await env.DB.prepare("SELECT id,name,source_type,access_status,license_status,last_synced_at FROM kti_sources WHERE source_type <> 'test' ORDER BY id LIMIT 100").all();
 return json({sources:results});
 }
 return json({error:"not found"},404);
 }catch{return json({error:"KTI database unavailable"},503)}
}

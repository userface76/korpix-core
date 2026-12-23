import {importCSV} from "./importer.js";
import {collect} from "./collector.js";
export async function intel(request,env){
 const path=new URL(request.url).pathname;
 const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
 if(["/api/v1/intel/collect","/api/v1/intel/evidence"].includes(path))return collect(request,env,path);
 if(path==="/api/v1/intel/import/csv")return importCSV(request,env);
 if(request.method!=="GET")return json({error:"method not allowed"},405);
 if(path==="/api/v1/intel/info")return json({name:"KORPIX Trust Intelligence",acronym:"KTI",motto:"Evidence Before Trust",target_ads:1000,mode:"manual_and_csv_collection"});
 if(!env.DB)return json({error:"database unavailable"},503);
 try{
 if(path==="/api/v1/intel/stats"){
 const row=await env.DB.prepare("SELECT (SELECT COUNT(*) FROM kti_ads) AS total_ads,(SELECT COUNT(*) FROM kti_sources) AS total_sources,(SELECT COUNT(*) FROM kti_evidence) AS total_evidence,(SELECT COUNT(*) FROM kti_threats) AS total_threats").first();
 return json({...row,target_ads:1000});
 }
 if(path==="/api/v1/intel/sources"){
 const {results}=await env.DB.prepare("SELECT id,name,source_type,access_status,license_status,last_synced_at FROM kti_sources ORDER BY id LIMIT 100").all();
 return json({sources:results});
 }
 return json({error:"not found"},404);
 }catch{return json({error:"KTI database unavailable"},503)}
}

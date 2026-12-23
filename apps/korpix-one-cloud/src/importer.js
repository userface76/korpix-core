import {parseCSV} from "./csv.js";
import {authorized} from "./collector.js";
import {digest} from "./policy.js";
const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
export async function normalizeGoogle(r){
 const a=r.advertiser_id,c=r.creative_id;
 if(!/^AR[0-9]{1,40}$/.test(a)||!/^CR[0-9]{1,40}$/.test(c))throw Error("Invalid Google IDs");
 const reference="https://adstransparency.google.com/advertiser/"+a+"/creative/"+c;
 const u=new URL(r.creative_page_url);
 if(u.origin!=="https://adstransparency.google.com"||u.pathname!==new URL(reference).pathname||u.username||u.password)throw Error("Invalid source URL");
 const type=String(r.ad_format_type||"").toLowerCase();
 if(!["text","image","video"].includes(type))throw Error("Unknown ad format");
 const name=String(r.advertiser_disclosed_name||"").trim();
 const location=String(r.advertiser_location||"").trim(),verification=String(r.advertiser_verification_status||"").trim();
 if(name.length>300||location.length>100||verification.length>100)throw Error("Field too long");
 return {id:"google:"+a+":"+c,reference,type,name,location,verification,fingerprint:await digest(JSON.stringify(["google-ad-identity-v1",a,c]))};
}
async function read(request){
 const reader=request.body?.getReader();if(!reader)throw Error("Missing body");let n=0,s="";const d=new TextDecoder("utf-8",{fatal:true});
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>512000){await reader.cancel();throw Error("File too large");}s+=d.decode(value,{stream:true});}return s+d.decode();
}
export async function importCSV(request,env){
 if(!await authorized(request,env))return json({error:"administrator authorization required"},401);
 if(request.method!=="POST")return json({error:"method not allowed"},405);
 if(!env.DB)return json({error:"database unavailable"},503);
 const preview=request.headers.get("X-KTI-Preview")==="1";
 if(!preview&&request.headers.get("X-KTI-Permission")!=="confirmed")return json({error:"Data reuse permission must be confirmed"},400);
 let rows;try{rows=parseCSV(await read(request));if(!rows.length)throw Error("Empty CSV");}catch(e){return json({error:e.message},400);}
 const valid=[],errors=[],seen=new Set();let duplicates=0;
 for(let i=0;i<rows.length;i++){try{const a=await normalizeGoogle(rows[i]);if(seen.has(a.id)){duplicates++;continue;}seen.add(a.id);valid.push(a);}catch(e){errors.push({row:i+2,error:e.message});}}
 if(errors.length)return json({total:rows.length,errors,inserted:0},400);
 if(preview)return json({total:rows.length,valid:valid.length,file_duplicates:duplicates,preview:true,sample:valid.slice(0,3),fingerprint_scope:"external_ad_identity_only"});
 try{
 const statements=valid.map(a=>env.DB.prepare("INSERT INTO kti_ads(id,source_id,source_reference,advertiser,content_type,fingerprint,signal,review_status) VALUES(?,'KTI-S001',?,?,?,?,'GRAY','pending') ON CONFLICT DO NOTHING").bind(a.id,a.reference,a.name||null,a.type,a.fingerprint));
 // Keep external metadata separate from verified evidence; atomic batch.
 const results=await env.DB.batch(statements.flatMap((stmt,i)=>{const a=valid[i];return [stmt,env.DB.prepare("INSERT INTO kti_google_metadata(ad_id,advertiser_location,verification_status) SELECT id,?,? FROM kti_ads WHERE id=? ON CONFLICT(ad_id) DO NOTHING").bind(a.location,a.verification,a.id)];}));
 const inserted=results.filter((_,i)=>i%2===0).reduce((n,r)=>n+Number(r.meta.changes||0),0);
 return json({total:rows.length,inserted,duplicates:duplicates+valid.length-inserted,signal:"GRAY",fingerprint_scope:"external_ad_identity_only"},inserted?201:200);
 }catch{return json({error:"Database import failed; check migration and source registration"},503);}
}

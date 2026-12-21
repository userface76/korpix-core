import {digest} from "./policy.js";
const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
export async function authorized(request,env){
 if(typeof env.KTI_ADMIN_TOKEN!=="string"||env.KTI_ADMIN_TOKEN.length<32)return false;
 const h=request.headers.get("Authorization")||"";
 if(!h.startsWith("Bearer ")||h.length>1024)return false;
 const a=await digest(h.slice(7)),b=await digest(env.KTI_ADMIN_TOKEN);
 let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}
function field(b,k,max,required=true){const v=b[k];if(v==null&&!required)return "";if(typeof v!=="string"||v.length>max||(required&&!v.trim()))throw Error(k);return v.trim();}
function url(v){const u=new URL(v);if(!["https:","http:"].includes(u.protocol)||u.username||u.password)throw Error("URL");return u.href;}
export async function normalizeAd(b){
 const source_id=field(b,"source_id",40),source_reference=url(field(b,"source_reference",2000)),advertiser=field(b,"advertiser",200),ad_text=field(b,"ad_text",8000,false),destination_url=field(b,"destination_url",2000,false),media_reference=field(b,"media_reference",2000,false),content_type=field(b,"content_type",20);
 if(!["text","image","video","url"].includes(content_type)||(!ad_text&&!media_reference&&!destination_url)||b.permission_confirmed!==true)throw Error("content or permission");
 const dest=destination_url?url(destination_url):"",media=media_reference?url(media_reference):"";
 if(["image","video"].includes(content_type)&&!media)throw Error("media reference required");
 const fingerprint=await digest(JSON.stringify([advertiser.normalize("NFC"),content_type,ad_text.normalize("NFC"),dest,media]));
 return {source_id,source_reference,advertiser,ad_text,destination_url:dest,media_reference:media,content_type,fingerprint,title:field(b,"title",300,false),category:field(b,"category",80,false),country:field(b,"country",80,false),language:field(b,"language",30,false)};
}
async function body(request){const reader=request.body?.getReader();if(!reader)throw Error();const decoder=new TextDecoder();let size=0,s="";while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>40000){await reader.cancel();throw Error();}s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}
export async function collect(request,env,path){
 if(!await authorized(request,env))return json({error:"administrator authorization required"},401);
 if(!env.DB)return json({error:"database unavailable"},503);
 if(request.method!=="POST")return json({error:"method not allowed"},405);
 let b,a;try{b=await body(request);if(!b||typeof b!=="object")throw Error();if(path.endsWith("/collect"))a=await normalizeAd(b);else a={ad_id:field(b,"ad_id",80),evidence_type:field(b,"evidence_type",80),source_name:field(b,"source_name",200),source_url:url(field(b,"source_url",2000)),finding:field(b,"finding",4000)};}catch{return json({error:"invalid input or permission not confirmed"},400)}
 try{
 if(path.endsWith("/collect")){
 const source=await env.DB.prepare("SELECT id FROM kti_sources WHERE id=?").bind(a.source_id).first();if(!source)return json({error:"unknown source"},400);
 const id=crypto.randomUUID();
 const result=await env.DB.prepare("INSERT INTO kti_ads(id,source_id,source_reference,advertiser,title,category,country,language,content_type,ad_text,destination_url,media_reference,fingerprint,signal,review_status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'GRAY','pending') ON CONFLICT(fingerprint) DO NOTHING").bind(id,a.source_id,a.source_reference,a.advertiser,a.title,a.category,a.country,a.language,a.content_type,a.ad_text,a.destination_url,a.media_reference,a.fingerprint).run();
 if(!result.meta.changes){const existing=await env.DB.prepare("SELECT id FROM kti_ads WHERE fingerprint=?").bind(a.fingerprint).first();return json({duplicate:true,id:existing?.id,fingerprint:a.fingerprint},200);}
 return json({id,fingerprint:a.fingerprint,signal:"GRAY",review_status:"pending"},201);
 }
 const ad=await env.DB.prepare("SELECT id FROM kti_ads WHERE id=?").bind(a.ad_id).first();if(!ad)return json({error:"unknown ad"},404);
 const id=crypto.randomUUID();
 await env.DB.prepare("INSERT INTO kti_evidence(id,ad_id,evidence_type,evidence_grade,source_name,source_url,finding,verification_status) VALUES(?,?,?,'E0',?,?,?,'pending')").bind(id,a.ad_id,a.evidence_type,a.source_name,a.source_url,a.finding).run();
 return json({id,verification_status:"pending",evidence_grade:"E0"},201);
 }catch{return json({error:"database operation failed"},503)}
}

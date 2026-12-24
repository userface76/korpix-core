import {uploadToken} from "./evidence.js";
import {digest} from "./policy.js";
const json=(v,s=200)=>Response.json(v,{status:s,headers:{"Cache-Control":"no-store"}});
const categories=new Set(["reward","withdrawal","payment","subscription","misleading","privacy","other"]);
export async function report(request,env){
 if(request.method!=="POST")return json({error:"method not allowed"},405);
 if(!env.DB||!env.KTI_ADMIN_TOKEN||env.KTI_ADMIN_TOKEN.length<32)return json({error:"report service unavailable"},503);
 if(request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"same origin required"},403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type")||""))return json({error:"JSON required"},415);
 const ip=request.headers.get("CF-Connecting-IP");
 if(!ip)return json({error:"report service unavailable"},503);
 try{
 const hour=Math.floor(Date.now()/3600000);
 const bucket=hour+":"+await digest(env.KTI_ADMIN_TOKEN+"\nktc\n"+ip+"\n"+hour);
 const limit=await env.DB.prepare("INSERT INTO ktc_rate_limits(bucket,count) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<5 RETURNING count").bind(bucket).first();
 if(!limit)return json({error:"rate limit exceeded"},429);
 await env.DB.prepare("DELETE FROM ktc_rate_limits WHERE CAST(substr(bucket,1,instr(bucket,':')-1) AS INTEGER) < ?").bind(hour-24).run();
 }catch{return json({error:"report service unavailable"},503)}
 let b,u,description;
 try{
 const reader=request.body?.getReader();if(!reader)throw Error();
 let n=0,s="";const d=new TextDecoder("utf-8",{fatal:true});
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>16000){await reader.cancel();return json({error:"body too large"},413)}s+=d.decode(value,{stream:true});}
 b=JSON.parse(s+d.decode());
 if(!b||typeof b.target_url!=="string"||b.target_url.length>2000||typeof b.description!=="string"||!categories.has(b.category)||b.consent!==true)throw Error();
 u=new URL(b.target_url);if(u.protocol!=="https:"||u.username||u.password)throw Error();
 u.hash=""; 
 // Keep only the Play package identifier; discard other query parameters.
 const packageId=u.hostname==="play.google.com"&&u.pathname==="/store/apps/details"?u.searchParams.get("id"):null;
 u.search="";if(packageId&&/^[a-zA-Z0-9_.]{1,200}$/.test(packageId))u.searchParams.set("id",packageId);
 description=b.description.trim().normalize("NFC");
 if(description.length<10||description.length>2000)throw Error();
 }catch{return json({error:"invalid report or consent missing"},400)}
 try{
 const fingerprint=await digest(JSON.stringify([u.href,b.category,description]));
 const id=crypto.randomUUID();
 const result=await env.DB.prepare("INSERT INTO ktc_reports(id,fingerprint,target_url,description,category) VALUES(?,?,?,?,?) ON CONFLICT(fingerprint) DO NOTHING").bind(id,fingerprint,u.href,description,b.category).run();
 if(!result.meta.changes)return json({accepted:true,duplicate:true,status:"pending"},200);
 return json({accepted:true,id,status:"pending",public_signal_changed:false,upload_token:env.EVIDENCE?await uploadToken(env.KTI_ADMIN_TOKEN,id,Date.now()+900000):null},201);
 }catch{return json({error:"report storage unavailable"},503)}
}

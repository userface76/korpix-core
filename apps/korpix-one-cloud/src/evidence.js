const json=(v,s=200)=>Response.json(v,{status:s,headers:{"Cache-Control":"no-store"}});
export const MAX=5*1024*1024;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
export async function uploadToken(secret,id,expiry){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return expiry+"."+hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode("ktc-upload:"+id+":"+expiry)));
}
export async function validToken(secret,id,token,now=Date.now()){
 if(!/^\d{13}\.[a-f0-9]{64}$/.test(token))return false;
 const expiry=Number(token.split(".")[0]);if(expiry<=now||expiry>now+900000)return false;
 const expected=await uploadToken(secret,id,expiry);let diff=0;
 for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^token.charCodeAt(i);
 return diff===0;
}
export function imageType(b){
 if(b.length<12)return null;
 if(b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217)return "image/jpeg";
 if([137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v)&&b.length>=33)return "image/png";
 if(String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP"&&b.length>=20&&new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(4,true)===b.length-8)return "image/webp";
 return null;
}
export async function evidence(request,env){
 if(request.method!=="POST")return json({error:"method not allowed"},405);
 if(!env.DB||!env.EVIDENCE||typeof env.KTI_ADMIN_TOKEN!=="string"||env.KTI_ADMIN_TOKEN.length<32)return json({error:"unavailable"},503);
 if(request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"same origin required"},403);
 const id=request.headers.get("X-Report-Id")||"",token=request.headers.get("X-Upload-Token")||"";
 if(!/^[a-f0-9-]{36}$/.test(id)||!await validToken(env.KTI_ADMIN_TOKEN,id,token))return json({error:"invalid upload authorization"},401);
 try{
 const row=await env.DB.prepare("SELECT id FROM ktc_reports WHERE id=? AND status='pending'").bind(id).first();
 if(!row)return json({error:"report unavailable"},404);
 const hour=Math.floor(Date.now()/3600000),bucket=hour+":upload:"+id;
 const limit=await env.DB.prepare("INSERT INTO ktc_rate_limits(bucket,count) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<10 RETURNING count").bind(bucket).first();
 if(!limit)return json({error:"rate limit"},429);
 const reader=request.body?.getReader();if(!reader)return json({error:"missing image"},400);
 const chunks=[];let n=0;while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>MAX){await reader.cancel();return json({error:"image too large"},413)}chunks.push(value)}
 const bytes=new Uint8Array(n);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
 const mime=imageType(bytes);if(!mime||mime!==request.headers.get("Content-Type"))return json({error:"invalid image format"},415);
 const sha=hex(await crypto.subtle.digest("SHA-256",bytes));
 const old=await env.DB.prepare("SELECT id FROM ktc_evidence WHERE report_id=? AND sha256=?").bind(id,sha).first();
 if(old)return json({accepted:true,duplicate:true,id:old.id});
 const eid=crypto.randomUUID(),key="ktc/"+id+"/"+eid;
 await env.EVIDENCE.put(key,bytes,{httpMetadata:{contentType:mime}});
 try{
 const result=await env.DB.prepare("INSERT INTO ktc_evidence(id,report_id,object_key,sha256,mime_type,size_bytes) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM ktc_evidence WHERE report_id=?)<5 AND EXISTS(SELECT 1 FROM ktc_reports WHERE id=? AND status='pending') ON CONFLICT(report_id,sha256) DO NOTHING").bind(eid,id,key,sha,mime,n,id,id).run();
 if(!result.meta.changes){await env.EVIDENCE.delete(key);const duplicate=await env.DB.prepare("SELECT id FROM ktc_evidence WHERE report_id=? AND sha256=?").bind(id,sha).first();return duplicate?json({accepted:true,duplicate:true,id:duplicate.id}):json({error:"attachment limit or report closed"},409)}
 }catch(e){/* A failed DB response can be ambiguous; preserve object for reconciliation. */return json({error:"storage reconciliation required"},503)}
 return json({accepted:true,id:eid,sha256:sha,status:"pending"},201);
 }catch{return json({error:"upload unavailable"},503)}
}

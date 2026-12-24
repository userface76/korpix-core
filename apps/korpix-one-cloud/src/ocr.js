export const ENGINE="tesseract.js@6.0.1", LANGUAGE="kor+eng";
export function validOCR(b){return !!b&&typeof b.text==="string"&&b.text.trim().length>0&&b.text.length<=20000&&typeof b.confidence==="number"&&Number.isFinite(b.confidence)&&b.confidence>=0&&b.confidence<=100&&typeof b.sha256==="string"&&/^[a-f0-9]{64}$/.test(b.sha256)}
const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function ocr(request,env,id){
 const m=request.method;
 if(!["GET","POST"].includes(m))return json({error:"method not allowed"},405);
 if(m==="POST"&&request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"same origin required"},403);
 const e=await env.DB.prepare("SELECT sha256 FROM ktc_evidence WHERE id=?").bind(id).first();
 if(!e)return json({error:"not found"},404);
 const lookup=()=>env.DB.prepare("SELECT * FROM ktc_ocr_results WHERE evidence_id=? AND source_sha256=? AND engine=? AND language=?").bind(id,e.sha256,ENGINE,LANGUAGE).first();
 if(m==="GET")return json({result:await lookup()});
 const reader=request.body?.getReader();if(!reader)return json({error:"missing body"},400);
 let size=0,s="";const d=new TextDecoder();
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>100000){await reader.cancel();return json({error:"body too large"},413)}s+=d.decode(value,{stream:true})}
 let b;try{b=JSON.parse(s+d.decode())}catch{return json({error:"invalid JSON"},400)}
 if(!validOCR(b)||b.sha256!==e.sha256)return json({error:"invalid OCR or source mismatch"},400);
 await env.DB.prepare("INSERT INTO ktc_ocr_results(id,evidence_id,source_sha256,engine,language,extracted_text,confidence) VALUES(?,?,?,?,?,?,?) ON CONFLICT(evidence_id,source_sha256,engine,language) DO NOTHING").bind(crypto.randomUUID(),id,e.sha256,ENGINE,LANGUAGE,b.text,b.confidence).run();
 return json({result:await lookup(),public_signal_changed:false});
}

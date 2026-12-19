import {evaluate,digest,signal} from "./policy.js";
const samples={normal:"DEMO: 문화 공연 안내",review:"DEMO: 광고주 확인 필요",risk:"DEMO: 사칭 위험 사례"};
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname==="/api/health")return json({version:"2.1.1",mode:"DEMO"});
 if(url.pathname==="/api/demo"&&request.method==="POST"){
  let body;try{body=await request.json()}catch{return json({error:"invalid JSON"},400)}
  if(!body||!Object.hasOwn(samples,body.sample))return json({error:"unknown sample"},400);
  const sample=body.sample,text=samples[sample],hash=await digest(text);
  const record={id:crypto.randomUUID(),sample,digest:hash,expires_at:Date.now()+600000};
  return json({record,text,signal:signal(record,hash),reason:evaluate(sample)[1],mode:"DEMO",signed:false});
 }
 if(url.pathname.startsWith("/api/"))return json({error:"not found"},404);
 return env.ASSETS.fetch(request);
}};
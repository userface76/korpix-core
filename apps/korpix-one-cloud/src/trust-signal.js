import {scan} from "./scan.js";
import {saveAssessment} from "./scan-storage.js";
import {TRUST_SIGNAL_DEFAULTS as defaults} from "../public/trust-signal-config.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
function display(signal){return {color:defaults.colors[signal],position:defaults.position,duration_ms:defaults.duration_ms,size:defaults.size};}
export async function trustSignal(request,env){
 if(request.method!=="POST")return json({error:"method not allowed"},405);
 let body;
 try{
  const reader=request.body?.getReader();if(!reader)return json({error:"missing body"},400);
  const chunks=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>40000){await reader.cancel();return json({error:"body too large"},413)}chunks.push(value)}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
  body=JSON.parse(new TextDecoder().decode(bytes));
 }catch{return json({error:"invalid input",signal:"GRAY",certified:false,display:display("GRAY")},400)}
 let result;
 try{result=await scan(body,env.DB)}catch{return json({error:"invalid scan input",signal:"GRAY",certified:false,display:display("GRAY")},400)}
 const signal=result.signal==="YELLOW"?"YELLOW":"GRAY";
 const storage=result.trust_memory.status==="HIT"?(body.save_assessment===true?"saved":"not_requested"):await saveAssessment(env.DB,result,body.save_assessment);
 return json({protocol:result.protocol,signal,certified:false,risk_status:result.risk_status,scope:result.scope,reasons:result.reasons,unverified:result.unverified,display:display(signal),memory:result.trust_memory.status,expires_at:result.trust_memory.expires_at,policy_version:result.policy_version,engine_version:result.community_risk.version,checked_at:result.checked_at,storage});
}

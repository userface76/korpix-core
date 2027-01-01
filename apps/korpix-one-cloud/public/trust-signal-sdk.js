import {TRUST_SIGNAL_DEFAULTS as defaults} from "./trust-signal-config.js";
export function createTrustSignal({endpoint="/api/v1/trust-signal",fetcher=globalThis.fetch.bind(globalThis)}={}){
 let node=null,timer=null,controller=null,generation=0;
 function hide(){generation++;controller?.abort();controller=null;clearTimeout(timer);node?.remove();node=null;}
 function render(signal){
  const host=document.createElement("div");host.setAttribute("role","status");
  host.setAttribute("aria-label",signal==="YELLOW"?"주의: 추가 확인 필요":"미검사: 검증 정보 부족");
  Object.assign(host.style,{position:"fixed",top:"calc(env(safe-area-inset-top, 0px) + 8px)",right:"8px",width:"24px",height:"56px",zIndex:"2147483647",pointerEvents:"none"});
  const root=host.attachShadow({mode:"closed"});
  const housing=document.createElement("div");Object.assign(housing.style,{background:"#171d24",border:"1px solid #68737e",borderRadius:"6px",height:"100%",boxSizing:"border-box",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"space-evenly"});
  for(let i=0;i<3;i++){const lamp=document.createElement("span");Object.assign(lamp.style,{width:"14px",height:"14px",borderRadius:"50%",background:i===(signal==="YELLOW"?1:2)?defaults.colors[signal]:"#414955"});housing.append(lamp)}
  root.append(housing);document.body.append(host);node=host;timer=setTimeout(hide,defaults.duration_ms);
 }
 async function show({type,content}={}){
  hide();const id=generation;const abort=new AbortController();controller=abort;
  const timeout=setTimeout(()=>abort.abort(),4000);let signal="GRAY";
  try{if(!["text","url"].includes(type)||typeof content!=="string"||!content.trim()||content.length>8000)throw Error("invalid input");
   const response=await fetcher(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,content,save_assessment:false}),signal:abort.signal,credentials:"omit",cache:"no-store"});
   if(response.ok){const data=await response.json();if(data.signal==="YELLOW"&&data.certified===false)signal="YELLOW";}
  }catch{}finally{clearTimeout(timeout)}
  if(id!==generation)return null;
  controller=null;render(signal);return signal;
 }
 return Object.freeze({show,hide,destroy:hide});
}

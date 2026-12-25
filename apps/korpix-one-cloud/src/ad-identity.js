export function parseAdIdentity(input){
 if(typeof input!=="string"||input.length>2000)return null;
 let u;try{u=new URL(input)}catch{return null}
 if(u.origin!=="https://adstransparency.google.com"||u.username||u.password)return null;
 const m=u.pathname.match(/^\/advertiser\/(AR[0-9]{1,40})\/creative\/(CR[0-9]{1,40})\/?$/);
 if(!m)return null;
 return {id:"google:"+m[1]+":"+m[2],reference:"https://adstransparency.google.com/advertiser/"+m[1]+"/creative/"+m[2]};
}
export async function lookupAdIdentity(input,DB){
 const identity=parseAdIdentity(input);
 const base={identity_version:"0.1.0",signal:"GRAY",certified:false,content_verified:false};
 if(!identity)return {...base,match:"unsupported_url"};
 if(!DB)return {...base,match:"unavailable"};
 try{
 const row=await DB.prepare("SELECT a.id,a.source_reference,a.advertiser,a.content_type FROM kti_ads a JOIN kti_sources s ON s.id=a.source_id WHERE a.id=? AND a.source_reference=? AND s.id='KTI-S001' AND s.source_type <> 'test'").bind(identity.id,identity.reference).first();
 return row?{...base,match:"exact_external_identity",ad:row}:{...base,match:"not_found"};
 }catch{return {...base,match:"unavailable"}}
}

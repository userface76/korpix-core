// Explicit opt-in only; never store raw input or modify public ad signals.
export async function saveAssessment(db,result,consent){
 if(consent!==true)return 'not_requested';
 if(!db)return 'unavailable';
 try{
 const write=await db.prepare("INSERT INTO kti_scan_assessments(fingerprint,input_type,policy_version,engine_version,signal,reasons_json,first_checked_at,last_checked_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(fingerprint,input_type,policy_version,engine_version) DO UPDATE SET signal=excluded.signal,reasons_json=excluded.reasons_json,last_checked_at=MAX(last_checked_at,excluded.last_checked_at)").bind(result.fingerprint,result.type,result.policy_version,result.community_risk.version,result.signal,JSON.stringify(result.reasons),result.checked_at,result.checked_at).run();
 return write.success===true?'saved':'unavailable';
 }catch{return 'unavailable'}
}

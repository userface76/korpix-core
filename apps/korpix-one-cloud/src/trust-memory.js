// Read-only advisory cache. Never extends freshness on a cache hit.
export const MEMORY_TTL_MS = 24 * 60 * 60 * 1000;
export async function lookupTrustMemory(db, key, now = Date.now()) {
  if (!db || !key || !/^[a-f0-9]{64}$/.test(key.fingerprint || "") ||
      !["url","text"].includes(key.type) ||
      typeof key.policy_version !== "string" ||
      typeof key.engine_version !== "string") return null;
  try {
    const row = await db.prepare("SELECT signal,reasons_json,last_checked_at FROM kti_scan_assessments WHERE fingerprint=? AND input_type=? AND policy_version=? AND engine_version=?")
      .bind(key.fingerprint,key.type,key.policy_version,key.engine_version).first();
    if (!row || !["GRAY","YELLOW"].includes(row.signal)) return null;
    const checked = Date.parse(row.last_checked_at);
    if (!Number.isFinite(checked) || !Number.isFinite(now) || checked > now || now - checked >= MEMORY_TTL_MS) return null;
    const reasons = JSON.parse(row.reasons_json);
    if (!Array.isArray(reasons) || reasons.length > 100 ||
        reasons.some(r => typeof r !== "string" || !/^[A-Z0-9_-]{1,100}$/.test(r)) ||
        (row.signal === "YELLOW") !== (reasons.length > 0)) return null;
    return {signal:row.signal,reasons,checked_at:new Date(checked).toISOString(),
      expires_at:new Date(checked+MEMORY_TTL_MS).toISOString(),certified:false,
      scope:"input_only",risk_status:row.signal==="YELLOW"?"suspected":"unknown"};
  } catch { return null; }
}

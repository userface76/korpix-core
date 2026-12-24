-- Candidate links only: no automatic verification or public signal changes.
CREATE TABLE IF NOT EXISTS kti_integration_links (
 id TEXT PRIMARY KEY,
 report_id TEXT NOT NULL REFERENCES ktc_reports(id),
 fraud_result_id TEXT NOT NULL REFERENCES ktc_fraud_results(id),
 ad_id TEXT NOT NULL REFERENCES kti_ads(id),
 kti_evidence_id TEXT UNIQUE REFERENCES kti_evidence(id),
 verification_status TEXT NOT NULL DEFAULT 'pending' CHECK(verification_status IN ('pending','rejected','verified','revoked')),
 policy_version TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 verified_at TEXT,
 expires_at TEXT,
 CHECK(verification_status <> 'verified' OR (kti_evidence_id IS NOT NULL AND verified_at IS NOT NULL AND expires_at IS NOT NULL AND expires_at > verified_at)),
 UNIQUE(fraud_result_id,ad_id)
);
CREATE INDEX IF NOT EXISTS kti_integration_report ON kti_integration_links(report_id);
CREATE INDEX IF NOT EXISTS kti_integration_ad ON kti_integration_links(ad_id,verification_status);
CREATE TRIGGER IF NOT EXISTS kti_integration_insert_guard
BEFORE INSERT ON kti_integration_links
BEGIN
 SELECT CASE WHEN NEW.verification_status <> 'pending' OR NEW.verified_at IS NOT NULL OR NEW.expires_at IS NOT NULL THEN RAISE(ABORT,'new link must be pending') END;
 SELECT CASE WHEN NOT EXISTS (
 SELECT 1 FROM ktc_fraud_results f JOIN ktc_ocr_results o ON o.id=f.ocr_result_id JOIN ktc_evidence e ON e.id=o.evidence_id
 WHERE f.id=NEW.fraud_result_id AND e.report_id=NEW.report_id AND o.source_sha256=e.sha256
 ) THEN RAISE(ABORT,'source chain mismatch') END;
 SELECT CASE WHEN NEW.kti_evidence_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM kti_evidence WHERE id=NEW.kti_evidence_id AND ad_id=NEW.ad_id) THEN RAISE(ABORT,'KTI evidence mismatch') END;
END;
CREATE TRIGGER IF NOT EXISTS kti_integration_update_guard
BEFORE UPDATE ON kti_integration_links
BEGIN
 SELECT CASE WHEN NEW.report_id<>OLD.report_id OR NEW.fraud_result_id<>OLD.fraud_result_id OR NEW.ad_id<>OLD.ad_id OR NEW.id<>OLD.id OR NEW.policy_version<>OLD.policy_version THEN RAISE(ABORT,'immutable link identity') END;
 SELECT CASE WHEN NEW.kti_evidence_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM kti_evidence WHERE id=NEW.kti_evidence_id AND ad_id=NEW.ad_id) THEN RAISE(ABORT,'KTI evidence mismatch') END;
 -- Verification is deliberately disabled until a dedicated audited workflow exists.
 SELECT CASE WHEN NEW.verification_status='verified' THEN RAISE(ABORT,'verification workflow not enabled') END;
END;

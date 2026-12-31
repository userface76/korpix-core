CREATE TABLE IF NOT EXISTS kti_scan_assessments (
 fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
 input_type TEXT NOT NULL CHECK(input_type IN ('url','text')),
 policy_version TEXT NOT NULL,
 engine_version TEXT NOT NULL,
 signal TEXT NOT NULL CHECK(signal IN ('GRAY','YELLOW')),
 reasons_json TEXT NOT NULL,
 first_checked_at TEXT NOT NULL,
 last_checked_at TEXT NOT NULL,
 PRIMARY KEY(fingerprint,input_type,policy_version,engine_version)
);
CREATE INDEX IF NOT EXISTS kti_scan_assessments_checked ON kti_scan_assessments(last_checked_at);

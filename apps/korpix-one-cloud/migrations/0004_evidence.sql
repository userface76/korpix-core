CREATE TABLE IF NOT EXISTS ktc_evidence (
 id TEXT PRIMARY KEY, report_id TEXT NOT NULL, object_key TEXT NOT NULL UNIQUE,
 sha256 TEXT NOT NULL CHECK(length(sha256)=64), mime_type TEXT NOT NULL,
 size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 1 AND 5242880),
 verification_status TEXT NOT NULL DEFAULT 'pending',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(report_id) REFERENCES ktc_reports(id), UNIQUE(report_id,sha256)
);
CREATE INDEX IF NOT EXISTS ktc_evidence_report ON ktc_evidence(report_id);
CREATE INDEX IF NOT EXISTS ktc_evidence_hash ON ktc_evidence(sha256);

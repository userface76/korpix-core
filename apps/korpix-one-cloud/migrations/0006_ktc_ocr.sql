CREATE TABLE IF NOT EXISTS ktc_ocr_results (
 id TEXT PRIMARY KEY,
 evidence_id TEXT NOT NULL REFERENCES ktc_evidence(id),
 source_sha256 TEXT NOT NULL CHECK(length(source_sha256)=64),
 engine TEXT NOT NULL,
 language TEXT NOT NULL,
 extracted_text TEXT NOT NULL CHECK(length(extracted_text)<=20000),
 confidence REAL CHECK(confidence BETWEEN 0 AND 100),
 provenance TEXT NOT NULL DEFAULT 'client_unverified' CHECK(provenance='client_unverified'),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(evidence_id,source_sha256,engine,language)
);
CREATE INDEX IF NOT EXISTS ktc_ocr_evidence ON ktc_ocr_results(evidence_id);

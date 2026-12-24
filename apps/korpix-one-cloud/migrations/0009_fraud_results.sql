CREATE TABLE IF NOT EXISTS ktc_fraud_results (
 id TEXT PRIMARY KEY,
 ocr_result_id TEXT NOT NULL REFERENCES ktc_ocr_results(id),
 rule_version TEXT NOT NULL,
 score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100),
 review_priority TEXT NOT NULL CHECK(review_priority IN ('high','normal','low','insufficient_evidence')),
 matches_json TEXT NOT NULL,
 provenance TEXT NOT NULL DEFAULT 'text_heuristic_unverified' CHECK(provenance='text_heuristic_unverified'),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(ocr_result_id,rule_version)
);
CREATE INDEX IF NOT EXISTS ktc_fraud_ocr ON ktc_fraud_results(ocr_result_id);

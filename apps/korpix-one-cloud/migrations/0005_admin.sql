CREATE TABLE IF NOT EXISTS ktc_admin_reviews (
 id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES ktc_reports(id),
 previous_status TEXT NOT NULL, new_status TEXT NOT NULL,
 reason TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ktc_admin_reviews_report ON ktc_admin_reviews(report_id);

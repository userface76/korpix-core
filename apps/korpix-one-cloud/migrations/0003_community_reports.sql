CREATE TABLE IF NOT EXISTS ktc_reports (
 id TEXT PRIMARY KEY,
 fingerprint TEXT NOT NULL UNIQUE,
 target_url TEXT NOT NULL,
 description TEXT NOT NULL,
 category TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewed','rejected')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ktc_reports_status ON ktc_reports(status,created_at);
CREATE TABLE IF NOT EXISTS ktc_rate_limits (
 bucket TEXT PRIMARY KEY,
 count INTEGER NOT NULL
);

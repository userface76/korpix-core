CREATE TABLE IF NOT EXISTS kti_google_metadata (
 ad_id TEXT PRIMARY KEY REFERENCES kti_ads(id),
 advertiser_location TEXT,
 verification_status TEXT,
 imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

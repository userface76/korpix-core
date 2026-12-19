CREATE TABLE IF NOT EXISTS demo_records (
 id TEXT PRIMARY KEY,
 sample TEXT NOT NULL CHECK(sample IN ('normal','review','risk')),
 digest TEXT NOT NULL CHECK(length(digest)=64),
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS demo_expiry ON demo_records(expires_at);

-- Audited candidate withdrawal; no public signal mutation.
CREATE TABLE IF NOT EXISTS kti_integration_withdrawals (
 link_id TEXT PRIMARY KEY REFERENCES kti_integration_links(id),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 5 AND 1000),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER IF NOT EXISTS kti_withdrawal_guard BEFORE INSERT ON kti_integration_withdrawals
BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM kti_integration_links WHERE id=NEW.link_id AND verification_status='pending') THEN RAISE(ABORT,'pending candidate required') END;
END;
CREATE TRIGGER IF NOT EXISTS kti_withdrawal_apply AFTER INSERT ON kti_integration_withdrawals
BEGIN
 UPDATE kti_integration_links SET verification_status='revoked' WHERE id=NEW.link_id AND verification_status='pending';
END;
CREATE TRIGGER IF NOT EXISTS kti_withdrawal_terminal BEFORE UPDATE ON kti_integration_links
BEGIN
 SELECT CASE WHEN OLD.verification_status='revoked' AND NEW.verification_status<>'revoked' THEN RAISE(ABORT,'withdrawal is terminal') END;
 SELECT CASE WHEN NEW.verification_status='revoked' AND OLD.verification_status<>'revoked' AND NOT EXISTS (SELECT 1 FROM kti_integration_withdrawals WHERE link_id=OLD.id) THEN RAISE(ABORT,'withdrawal audit required') END;
END;
CREATE TRIGGER IF NOT EXISTS kti_withdrawal_no_update BEFORE UPDATE ON kti_integration_withdrawals BEGIN SELECT RAISE(ABORT,'immutable audit'); END;
CREATE TRIGGER IF NOT EXISTS kti_withdrawal_no_delete BEFORE DELETE ON kti_integration_withdrawals BEGIN SELECT RAISE(ABORT,'immutable audit'); END;

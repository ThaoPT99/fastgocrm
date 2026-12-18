DROP TRIGGER records_partner_owner_guard;
--> statement-breakpoint
CREATE TRIGGER records_transfer_partner_links
AFTER UPDATE OF owner ON records
WHEN OLD.kind = 'partner' AND NEW.owner <> OLD.owner
BEGIN
  UPDATE records
  SET owner = NEW.owner,
      performed_by = CASE WHEN kind = 'activity' THEN COALESCE(performed_by, OLD.owner) ELSE performed_by END,
      version = version + 1
  WHERE partner_id = OLD.id;
END;

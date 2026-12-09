ALTER TABLE daily_plans ADD COLUMN tasks TEXT;
--> statement-breakpoint
ALTER TABLE records ADD COLUMN created_day TEXT;
--> statement-breakpoint
ALTER TABLE records ADD COLUMN created_by TEXT;
--> statement-breakpoint
CREATE TABLE employee_goals (owner TEXT NOT NULL REFERENCES members(email), period TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL, metric TEXT NOT NULL, target INTEGER NOT NULL, version INTEGER NOT NULL, PRIMARY KEY(owner,period,start,metric));

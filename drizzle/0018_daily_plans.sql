CREATE TABLE daily_plans (owner TEXT NOT NULL REFERENCES members(email), day TEXT NOT NULL, content TEXT NOT NULL, version INTEGER NOT NULL, PRIMARY KEY (owner, day));

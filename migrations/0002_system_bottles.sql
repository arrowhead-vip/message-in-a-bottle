-- Starter bottles written by the app, not by people.
-- source = 'system' bottles are labelled on the shore and only handed out
-- when there aren't enough real bottles.
ALTER TABLE bottles ADD COLUMN source TEXT NOT NULL DEFAULT 'user';
ALTER TABLE deliveries ADD COLUMN bottle_source TEXT NOT NULL DEFAULT 'user';

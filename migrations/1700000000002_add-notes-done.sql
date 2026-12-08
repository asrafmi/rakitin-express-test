-- Up Migration
ALTER TABLE notes ADD COLUMN done boolean NOT NULL DEFAULT false;

-- Down Migration
ALTER TABLE notes DROP COLUMN done;

-- FC SOTOYAMA shared events and attendance data.
-- Review this file before running it in Neon SQL Editor.
-- This migration is additive only: it does not drop, truncate, or delete data.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  start_time time NOT NULL,
  venue text NOT NULL CHECK (char_length(btrim(venue)) > 0),
  venue_url text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by_member_id text,
  CONSTRAINT events_venue_url_http_https_check
    CHECK (venue_url IS NULL OR venue_url ~* '^https?://')
);

CREATE TABLE responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  member_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('join', 'pending', 'absent')),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT responses_event_member_unique UNIQUE (event_id, member_id)
);

CREATE INDEX events_active_date_start_time_idx
  ON events (date, start_time)
  WHERE deleted_at IS NULL;

CREATE INDEX responses_event_id_idx ON responses (event_id);

CREATE FUNCTION fc_sotoyama_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER events_set_updated_at
BEFORE UPDATE ON events
FOR EACH ROW
EXECUTE FUNCTION fc_sotoyama_set_updated_at();

CREATE TRIGGER responses_set_updated_at
BEFORE UPDATE ON responses
FOR EACH ROW
EXECUTE FUNCTION fc_sotoyama_set_updated_at();

COMMIT;

-- Additive only. Verify the target is the approved development branch before testing.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '15s';

CREATE TABLE guest_responses (
  id uuid PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  name_key text NOT NULL CHECK (char_length(name_key) BETWEEN 1 AND 240),
  name_number integer NOT NULL CHECK (name_number > 0),
  status text NOT NULL CHECK (status IN ('join', 'pending', 'absent')),
  comment text NOT NULL DEFAULT '' CHECK (char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  cancelled_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  UNIQUE (event_id, name_key, name_number)
);

CREATE INDEX guest_responses_event_order_idx ON guest_responses (event_id, created_at, id);
CREATE INDEX guest_responses_active_counts_idx ON guest_responses (event_id, status) WHERE cancelled_at IS NULL;
COMMIT;

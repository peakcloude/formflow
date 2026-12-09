CREATE TABLE IF NOT EXISTS form_fields (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  form_id BIGINT NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  label VARCHAR(200) NOT NULL,
  type VARCHAR(30) NOT NULL CHECK (type IN ('text', 'textarea', 'email', 'number', 'select', 'checkbox', 'date')),
  required BOOLEAN NOT NULL DEFAULT FALSE,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS form_fields_form_position_idx ON form_fields(form_id, position, id);

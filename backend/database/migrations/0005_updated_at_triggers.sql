-- updated_at used to be filled in by the ORM; the database now does it itself.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := (now() AT TIME ZONE 'UTC')::timestamp(3);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t text;
BEGIN
  FOR t IN SELECT table_name FROM information_schema.columns WHERE table_schema = current_schema() AND column_name = 'updated_at' LOOP
    EXECUTE format('ALTER TABLE %I ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP', t);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END;
$$;

-- A product without extra images has an empty list, not NULL
UPDATE products SET images = '{}' WHERE images IS NULL;
ALTER TABLE products ALTER COLUMN images SET DEFAULT '{}';

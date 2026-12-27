-- Up Migration

ALTER TABLE orders ADD COLUMN delivery_fee integer NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0);

-- Down Migration

ALTER TABLE orders DROP COLUMN delivery_fee;

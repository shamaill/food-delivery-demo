-- Up Migration

-- NULL means that the customer wrote no note.
ALTER TABLE orders ADD COLUMN note text CHECK (length(note) BETWEEN 1 AND 200);

-- Down Migration

ALTER TABLE orders DROP COLUMN note;

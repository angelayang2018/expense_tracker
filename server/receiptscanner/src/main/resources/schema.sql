CREATE TABLE IF NOT EXISTS receipts (
    id BIGSERIAL PRIMARY KEY,
    merchant VARCHAR(255),
    receipt_date DATE,
    amount DOUBLE PRECISION,
    tax DOUBLE PRECISION,
    tip DOUBLE PRECISION,
    currency VARCHAR(16),
    payment_type VARCHAR(64),
    category VARCHAR(64) NOT NULL DEFAULT 'Other',
    image_key VARCHAR(512),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE receipts ADD COLUMN IF NOT EXISTS image_key VARCHAR(512);

CREATE TABLE IF NOT EXISTS line_items (
    id BIGSERIAL PRIMARY KEY,
    receipt_id BIGINT NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
    description TEXT,
    quantity VARCHAR(64),
    unit_price VARCHAR(64),
    amount VARCHAR(64)
);

CREATE TABLE tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    number INT UNIQUE NOT NULL,
    area VARCHAR(50),
    capacity INT DEFAULT 4,
    status VARCHAR(20) DEFAULT 'kosong'
        CHECK (status IN ('kosong','terisi','menunggu_konfirmasi','menunggu_bayar','selesai')),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE qr_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_id UUID REFERENCES tables(id) ON DELETE CASCADE,
    token VARCHAR(64) UNIQUE NOT NULL,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tables_status ON tables(status);
CREATE INDEX idx_qr_token ON qr_codes(token);

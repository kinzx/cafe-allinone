-- QR + GPS attendance verification settings and columns

CREATE TABLE IF NOT EXISTS attendance_settings (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    cafe_lat DOUBLE PRECISION,
    cafe_lng DOUBLE PRECISION,
    radius_meters INT NOT NULL DEFAULT 100 CHECK (radius_meters BETWEEN 10 AND 5000),
    qr_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
    require_qr_gps BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO attendance_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE attendance
    ADD COLUMN IF NOT EXISTS clock_in_lat DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS clock_in_lng DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS clock_in_distance_m INT,
    ADD COLUMN IF NOT EXISTS clock_out_lat DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS clock_out_lng DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS clock_out_distance_m INT,
    ADD COLUMN IF NOT EXISTS qr_verified BOOLEAN NOT NULL DEFAULT FALSE;

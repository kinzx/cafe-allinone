-- Barista mobile app support: personal shift availability requests & shift handovers

CREATE TABLE IF NOT EXISTS shift_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    shift_type VARCHAR(16) NOT NULL CHECK (shift_type IN ('pagi', 'malam', 'libur')),
    status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    note TEXT,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, date, shift_type)
);

CREATE INDEX IF NOT EXISTS idx_shift_requests_user_date ON shift_requests(user_id, date);
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON shift_requests(status);

CREATE TABLE IF NOT EXISTS barista_handovers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    shift_type VARCHAR(16) NOT NULL CHECK (shift_type IN ('pagi', 'malam')),
    checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_barista_handovers_date ON barista_handovers(date DESC, created_at DESC);

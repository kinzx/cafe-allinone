-- Control when staff/baristas are allowed to fill in their monthly shift schedules

CREATE TABLE IF NOT EXISTS shift_schedule_windows (
    month VARCHAR(7) PRIMARY KEY,
    mode VARCHAR(16) NOT NULL DEFAULT 'closed' CHECK (mode IN ('auto', 'open', 'closed')),
    open_at TIMESTAMPTZ,
    close_at TIMESTAMPTZ,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

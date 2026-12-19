CREATE TABLE shifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL,
    type VARCHAR(10) NOT NULL CHECK (type IN ('pagi','malam')),
    slot_count INT DEFAULT 1 CHECK (slot_count BETWEEN 1 AND 4),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(date, type)
);

CREATE TABLE shift_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shift_id UUID REFERENCES shifts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(shift_id, user_id)
);

CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    shift_id UUID REFERENCES shifts(id),
    clock_in TIMESTAMPTZ,
    clock_out TIMESTAMPTZ,
    late_minutes INT DEFAULT 0,
    overtime_minutes INT DEFAULT 0,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_shifts_date ON shifts(date);
CREATE INDEX idx_attendance_user ON attendance(user_id);
CREATE INDEX idx_attendance_shift ON attendance(shift_id);

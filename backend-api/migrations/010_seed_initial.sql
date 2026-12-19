-- Kategori menu
INSERT INTO menu_categories (name, sort) VALUES
('Kopi', 1),
('Non-Kopi', 2),
('Makanan', 3),
('Snack', 4),
('Dessert', 5)
ON CONFLICT DO NOTHING;

-- 22 meja
INSERT INTO tables (number, area, capacity)
SELECT g,
       CASE WHEN g <= 12 THEN 'Indoor' ELSE 'Outdoor' END,
       4
FROM generate_series(1, 22) AS g
ON CONFLICT (number) DO NOTHING;

-- QR token per meja
INSERT INTO qr_codes (table_id, token)
SELECT t.id, encode(gen_random_bytes(16), 'hex')
FROM tables t
WHERE NOT EXISTS (SELECT 1 FROM qr_codes q WHERE q.table_id = t.id);

-- User awal (PIN default: 123456 — WAJIB diganti!)
INSERT INTO users (name, role, phone, pin_hash)
SELECT v.name, v.role, v.phone, crypt('123456', gen_salt('bf'))
FROM (VALUES
  ('Owner',     'owner',   '081100000001'),
  ('Manager',   'manager', '081100000002'),
  ('Kasir 1',   'kasir',   '081100000003'),
  ('Barista 1', 'barista', '081100000004')
) AS v(name, role, phone)
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.phone = v.phone);

-- Kategori menu
INSERT INTO menu_categories (name, sort)
SELECT v.name, v.sort
FROM (VALUES
  ('Kopi', 1),
  ('Non-Kopi', 2),
  ('Makanan', 3),
  ('Snack', 4),
  ('Dessert', 5)
) AS v(name, sort)
WHERE NOT EXISTS (SELECT 1 FROM menu_categories c WHERE c.name = v.name);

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

-- Menu awal (contoh katalog MVP)
INSERT INTO menus (category_id, name, description, price)
SELECT c.id, v.name, v.description, v.price
FROM (VALUES
  ('Kopi',     'Espresso',           'Single shot espresso house blend arabika',      20000),
  ('Kopi',     'Americano',          'Espresso dengan air panas atau es batu',        22000),
  ('Kopi',     'Caffe Latte',        'Espresso lembut dengan steamed milk creamy',    28000),
  ('Kopi',     'Es Kopi Susu Aren',  'Espresso, susu segar, dan gula aren organik',   26000),
  ('Non-Kopi', 'Matcha Latte',       'Pure Japanese matcha dengan susu segar',        30000),
  ('Non-Kopi', 'Chocolate Signature','Cokelat Belgia pekat panas atau dingin',        28000),
  ('Makanan',  'Nasi Goreng Cafe',   'Nasi goreng spesial dengan telur mata sapi',    35000),
  ('Makanan',  'Chicken Katsu Rice', 'Nasi hangat dengan ayam katsu renyah',          38000),
  ('Snack',    'French Fries',       'Kentang goreng renyah dengan saus sambal',      22000),
  ('Dessert',  'Butter Croissant',   'Croissant panggang hangat renyah berlapis',     25000)
) AS v(cat_name, name, description, price)
INNER JOIN menu_categories c ON c.name = v.cat_name
WHERE NOT EXISTS (SELECT 1 FROM menus m WHERE m.name = v.name);

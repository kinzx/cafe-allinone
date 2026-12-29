-- Normalize shift slot defaults: pagi = 1 person, malam = 2 persons
UPDATE shifts SET slot_count = 1 WHERE type = 'pagi' AND slot_count > 1;
UPDATE shifts SET slot_count = 2 WHERE type = 'malam' AND slot_count > 2;

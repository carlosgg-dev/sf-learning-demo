-- Synthetic dataset: fictional data only. Each issue that changes a screen adds the rows it needs.

-- Vehicles inside: one from an earlier day and two from this morning, so registering any of these
-- plates shows "ya está dentro".
INSERT INTO entries (plate, entered_at) VALUES
  ('7788KLM', '2026-12-04T18:05:00Z'),
  ('4321BCD', '2026-12-05T07:40:00Z'),
  ('2468GHJ', '2026-12-05T08:55:00Z');

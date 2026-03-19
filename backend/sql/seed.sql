INSERT INTO users (full_name, username, password_hash, role, is_active)
VALUES
  ('System Administrator', 'admin', crypt('123456', gen_salt('bf')), 'admin', TRUE),
  ('Front Desk Staff', 'staff', crypt('123456', gen_salt('bf')), 'staff', TRUE);

INSERT INTO settings (
  id,
  business_name,
  logo_url,
  phone,
  address,
  default_currency,
  language,
  water_price_per_unit,
  electricity_price_per_unit,
  invoice_prefix,
  receipt_footer,
  bank_account_details,
  bank_payment_image_url,
  late_fee_default,
  contract_expiry_alert_days,
  unpaid_invoice_alert_days
)
VALUES (
  1,
  'Room Rental Management System',
  NULL,
  '012 345 678',
  'Phnom Penh, Cambodia',
  'USD',
  'km',
  0.50,
  0.30,
  'INV',
  'Thank you for your payment.',
  E'ABA Bank\nAccount Name: Room Rental Management System\nAccount No: 001 234 567\n\nACLEDA Bank\nAccount Name: Room Rental Management System\nAccount No: 1234 5678 9012',
  NULL,
  5.00,
  7,
  3
);

INSERT INTO rooms (room_number, floor, building_block, room_type, rent_price, deposit_amount, status, size, notes)
VALUES
  ('A101', 1, 'A', 'Standard', 120.00, 120.00, 'occupied', '20m2', 'Ground floor room'),
  ('A102', 1, 'A', 'Standard', 120.00, 120.00, 'occupied', '20m2', NULL),
  ('A103', 1, 'A', 'Deluxe', 160.00, 160.00, 'available', '25m2', NULL),
  ('A201', 2, 'A', 'Standard', 125.00, 125.00, 'occupied', '20m2', NULL),
  ('A202', 2, 'A', 'Deluxe', 170.00, 170.00, 'reserved', '26m2', NULL),
  ('A203', 2, 'A', 'Standard', 130.00, 130.00, 'available', '21m2', NULL),
  ('B101', 1, 'B', 'Studio', 150.00, 150.00, 'occupied', '22m2', NULL),
  ('B102', 1, 'B', 'Studio', 150.00, 150.00, 'maintenance', '22m2', 'Aircon service'),
  ('B201', 2, 'B', 'Family', 220.00, 220.00, 'occupied', '35m2', NULL),
  ('B202', 2, 'B', 'Standard', 135.00, 135.00, 'available', '21m2', NULL);

INSERT INTO tenants (
  full_name,
  gender,
  phone,
  national_id,
  date_of_birth,
  address,
  emergency_contact_name,
  emergency_contact_phone,
  move_in_date,
  photo_url,
  notes
)
VALUES
  ('Sokha Chan', 'male', '012111111', 'NID001', '1995-04-10', 'Kandal, Cambodia', 'Chan Dara', '012900001', '2026-01-01', NULL, 'Long-term tenant'),
  ('Sreypov Lim', 'female', '012222222', 'NID002', '1997-08-20', 'Takeo, Cambodia', 'Lim Chenda', '012900002', '2026-01-15', NULL, NULL),
  ('Visal Heng', 'male', '012333333', 'NID003', '1993-03-03', 'Kampong Cham, Cambodia', 'Heng Vanna', '012900003', '2026-02-01', NULL, NULL),
  ('Malis Phan', 'female', '012444444', 'NID004', '2000-11-11', 'Phnom Penh, Cambodia', 'Phan Sopheak', '012900004', '2026-02-10', NULL, NULL),
  ('Rina Touch', 'female', '012555555', 'NID005', '1998-06-16', 'Siem Reap, Cambodia', 'Touch Vanna', '012900005', '2026-02-15', NULL, 'Prefers QR payments');

INSERT INTO contracts (
  tenant_id,
  room_id,
  start_date,
  end_date,
  monthly_rent,
  deposit_amount,
  contract_status,
  terms,
  created_by
)
VALUES
  (1, 1, '2026-01-01', '2026-12-31', 120.00, 120.00, 'active', '12-month contract', 1),
  (2, 2, '2026-01-15', '2026-09-14', 120.00, 120.00, 'active', '9-month contract', 1),
  (3, 4, '2026-02-01', '2026-08-31', 125.00, 125.00, 'active', '6-month contract', 1),
  (4, 7, '2026-02-10', '2026-08-09', 150.00, 150.00, 'active', '6-month contract', 1),
  (5, 9, '2026-02-15', '2026-09-14', 220.00, 220.00, 'active', '7-month contract', 1),
  (5, 5, '2026-03-20', '2026-12-19', 170.00, 170.00, 'pending', 'Upcoming transfer', 1);

INSERT INTO utility_readings (
  room_id,
  billing_month,
  previous_water_reading,
  current_water_reading,
  water_price_per_unit,
  previous_electricity_reading,
  current_electricity_reading,
  electricity_price_per_unit,
  recorded_by
)
VALUES
  (1, '2026-02-01', 100, 112, 0.50, 500, 575, 0.30, 2),
  (2, '2026-02-01', 90, 101, 0.50, 430, 498, 0.30, 2),
  (4, '2026-02-01', 80, 89, 0.50, 390, 452, 0.30, 2),
  (7, '2026-02-01', 60, 71, 0.50, 350, 425, 0.30, 2),
  (9, '2026-02-01', 120, 136, 0.50, 640, 728, 0.30, 2),
  (1, '2026-03-01', 112, 126, 0.50, 575, 660, 0.30, 2),
  (2, '2026-03-01', 101, 111, 0.50, 498, 565, 0.30, 2),
  (4, '2026-03-01', 89, 98, 0.50, 452, 512, 0.30, 2),
  (7, '2026-03-01', 71, 82, 0.50, 425, 502, 0.30, 2),
  (9, '2026-03-01', 136, 149, 0.50, 728, 814, 0.30, 2);

INSERT INTO invoices (
  invoice_number,
  room_id,
  tenant_id,
  contract_id,
  billing_month,
  rent_amount,
  water_amount,
  electricity_amount,
  other_amount,
  discount_amount,
  penalty_amount,
  paid_amount,
  invoice_status,
  due_date,
  issued_date,
  notes,
  created_by
)
VALUES
  ('INV-202602-0001', 1, 1, 1, '2026-02-01', 120.00, 6.00, 22.50, 0, 0, 0, 148.50, 'paid', '2026-02-05', '2026-02-01', 'February invoice', 2),
  ('INV-202602-0002', 2, 2, 2, '2026-02-01', 120.00, 5.50, 20.40, 0, 0, 0, 70.00, 'partial', '2026-02-05', '2026-02-01', 'February invoice', 2),
  ('INV-202602-0003', 4, 3, 3, '2026-02-01', 125.00, 4.50, 18.60, 0, 0, 0, 0.00, 'unpaid', '2026-02-05', '2026-02-01', 'February invoice', 2),
  ('INV-202602-0004', 7, 4, 4, '2026-02-01', 150.00, 5.50, 22.50, 5, 0, 0, 183.00, 'paid', '2026-02-05', '2026-02-01', 'February invoice', 2),
  ('INV-202602-0005', 9, 5, 5, '2026-02-01', 220.00, 8.00, 26.40, 0, 5, 0, 100.00, 'partial', '2026-02-05', '2026-02-01', 'February invoice', 2),
  ('INV-202603-0001', 1, 1, 1, '2026-03-01', 120.00, 7.00, 25.50, 0, 0, 0, 0.00, 'unpaid', '2026-03-05', '2026-03-01', 'March invoice', 2),
  ('INV-202603-0002', 2, 2, 2, '2026-03-01', 120.00, 5.00, 20.10, 0, 0, 0, 0.00, 'unpaid', '2026-03-05', '2026-03-01', 'March invoice', 2);

INSERT INTO payments (
  invoice_id,
  payment_date,
  payment_method,
  amount,
  reference_no,
  notes,
  received_by
)
VALUES
  (1, '2026-02-03', 'cash', 148.50, NULL, 'Full payment', 2),
  (2, '2026-02-04', 'cash', 70.00, NULL, 'Initial deposit toward bill', 2),
  (4, '2026-02-04', 'qr', 183.00, 'QR-2401', 'ABA QR paid', 2),
  (5, '2026-02-05', 'bank_transfer', 100.00, 'BT-8891', 'Partial payment', 2);

INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
VALUES
  (1, 'seed.create', 'system', NULL, '{"message":"Seed data created"}'::jsonb),
  (2, 'payment.create', 'invoice', 1, '{"invoice_number":"INV-202602-0001"}'::jsonb);

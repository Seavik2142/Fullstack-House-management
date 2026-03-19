CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS utility_readings CASCADE;
DROP TABLE IF EXISTS contracts CASCADE;
DROP TABLE IF EXISTS tenants CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'staff')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rooms (
  id BIGSERIAL PRIMARY KEY,
  room_number VARCHAR(30) NOT NULL UNIQUE,
  floor INTEGER NOT NULL,
  building_block VARCHAR(50) NOT NULL,
  room_type VARCHAR(50) NOT NULL,
  rent_price NUMERIC(12, 2) NOT NULL CHECK (rent_price >= 0),
  deposit_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'maintenance')),
  size VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tenants (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  gender VARCHAR(20) NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  phone VARCHAR(30) NOT NULL,
  national_id VARCHAR(50),
  date_of_birth DATE,
  address TEXT NOT NULL,
  emergency_contact_name VARCHAR(150),
  emergency_contact_phone VARCHAR(30),
  move_in_date DATE NOT NULL,
  photo_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tenants_national_id_unique UNIQUE (national_id)
);

CREATE TABLE settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name VARCHAR(200) NOT NULL,
  logo_url TEXT,
  phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  default_currency VARCHAR(10) NOT NULL CHECK (default_currency IN ('USD', 'KHR')),
  language VARCHAR(10) NOT NULL DEFAULT 'km',
  water_price_per_unit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (water_price_per_unit >= 0),
  electricity_price_per_unit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (electricity_price_per_unit >= 0),
  invoice_prefix VARCHAR(20) NOT NULL DEFAULT 'INV',
  receipt_footer TEXT,
  bank_account_details TEXT,
  bank_payment_image_url TEXT,
  late_fee_default NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (late_fee_default >= 0),
  contract_expiry_alert_days INTEGER NOT NULL DEFAULT 7 CHECK (contract_expiry_alert_days >= 0),
  unpaid_invoice_alert_days INTEGER NOT NULL DEFAULT 3 CHECK (unpaid_invoice_alert_days >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contracts (
  id BIGSERIAL PRIMARY KEY,
  tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  room_id BIGINT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  monthly_rent NUMERIC(12, 2) NOT NULL CHECK (monthly_rent >= 0),
  deposit_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  contract_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (contract_status IN ('active', 'expired', 'terminated', 'pending')),
  terms TEXT,
  created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date >= start_date)
);

CREATE UNIQUE INDEX contracts_one_active_room_idx
  ON contracts (room_id)
  WHERE contract_status = 'active';

CREATE UNIQUE INDEX contracts_one_active_tenant_idx
  ON contracts (tenant_id)
  WHERE contract_status = 'active';

CREATE TABLE utility_readings (
  id BIGSERIAL PRIMARY KEY,
  room_id BIGINT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  billing_month DATE NOT NULL,
  previous_water_reading NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (previous_water_reading >= 0),
  current_water_reading NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (current_water_reading >= previous_water_reading),
  water_usage NUMERIC(12, 2) GENERATED ALWAYS AS (current_water_reading - previous_water_reading) STORED,
  water_price_per_unit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (water_price_per_unit >= 0),
  water_total NUMERIC(12, 2) GENERATED ALWAYS AS ((current_water_reading - previous_water_reading) * water_price_per_unit) STORED,
  previous_electricity_reading NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (previous_electricity_reading >= 0),
  current_electricity_reading NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (current_electricity_reading >= previous_electricity_reading),
  electricity_usage NUMERIC(12, 2) GENERATED ALWAYS AS (current_electricity_reading - previous_electricity_reading) STORED,
  electricity_price_per_unit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (electricity_price_per_unit >= 0),
  electricity_total NUMERIC(12, 2) GENERATED ALWAYS AS ((current_electricity_reading - previous_electricity_reading) * electricity_price_per_unit) STORED,
  recorded_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT utility_one_room_month UNIQUE (room_id, billing_month)
);

CREATE TABLE invoices (
  id BIGSERIAL PRIMARY KEY,
  invoice_number VARCHAR(50) NOT NULL UNIQUE,
  room_id BIGINT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  contract_id BIGINT NOT NULL REFERENCES contracts(id) ON DELETE RESTRICT,
  billing_month DATE NOT NULL,
  rent_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (rent_amount >= 0),
  water_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (water_amount >= 0),
  electricity_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (electricity_amount >= 0),
  other_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (other_amount >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  penalty_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (penalty_amount >= 0),
  subtotal NUMERIC(12, 2) GENERATED ALWAYS AS (rent_amount + water_amount + electricity_amount + other_amount) STORED,
  total_amount NUMERIC(12, 2) GENERATED ALWAYS AS ((rent_amount + water_amount + electricity_amount + other_amount - discount_amount) + penalty_amount) STORED,
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_due NUMERIC(12, 2) GENERATED ALWAYS AS (((rent_amount + water_amount + electricity_amount + other_amount - discount_amount) + penalty_amount) - paid_amount) STORED,
  invoice_status VARCHAR(20) NOT NULL DEFAULT 'unpaid' CHECK (invoice_status IN ('unpaid', 'partial', 'paid', 'cancelled')),
  due_date DATE NOT NULL,
  issued_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT invoices_contract_month_unique UNIQUE (contract_id, billing_month)
);

CREATE TABLE payments (
  id BIGSERIAL PRIMARY KEY,
  invoice_id BIGINT NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  payment_date DATE NOT NULL,
  payment_method VARCHAR(30) NOT NULL CHECK (payment_method IN ('cash', 'bank_transfer', 'qr')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  reference_no VARCHAR(100),
  notes TEXT,
  received_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE activity_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id BIGINT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX users_role_idx ON users(role);
CREATE INDEX rooms_status_idx ON rooms(status);
CREATE INDEX rooms_floor_idx ON rooms(floor);
CREATE INDEX tenants_full_name_idx ON tenants(full_name);
CREATE INDEX tenants_phone_idx ON tenants(phone);
CREATE INDEX contracts_status_idx ON contracts(contract_status);
CREATE INDEX contracts_end_date_idx ON contracts(end_date);
CREATE INDEX utility_readings_billing_month_idx ON utility_readings(billing_month);
CREATE INDEX invoices_status_idx ON invoices(invoice_status);
CREATE INDEX invoices_billing_month_idx ON invoices(billing_month);
CREATE INDEX invoices_due_date_idx ON invoices(due_date);
CREATE INDEX payments_payment_date_idx ON payments(payment_date);
CREATE INDEX activity_logs_entity_idx ON activity_logs(entity_type, entity_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER set_rooms_updated_at
BEFORE UPDATE ON rooms
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER set_tenants_updated_at
BEFORE UPDATE ON tenants
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER set_settings_updated_at
BEFORE UPDATE ON settings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER set_contracts_updated_at
BEFORE UPDATE ON contracts
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER set_utility_readings_updated_at
BEFORE UPDATE ON utility_readings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER set_invoices_updated_at
BEFORE UPDATE ON invoices
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ==========================================================
-- SITE SETTINGS TABLE
-- ==========================================================

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Admins can manage everything
DROP POLICY IF EXISTS "Admins manage site_settings" ON site_settings;
CREATE POLICY "Admins manage site_settings" ON site_settings
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Public can read specific settings (like platform name, currency)
DROP POLICY IF EXISTS "Public view site_settings" ON site_settings;
CREATE POLICY "Public view site_settings" ON site_settings
  FOR SELECT TO authenticated USING (true);

-- Insert default settings
INSERT INTO site_settings (id, value)
VALUES ('platform', '{
  "name": "Tansify Global",
  "support_email": "support@tansify.com",
  "currency": "FCFA (XOF)",
  "two_factor_auth": true,
  "session_timeout": "24 heures",
  "force_verification": true,
  "alert_new_orders": true,
  "notify_payment": true,
  "newsletter": false
}')
ON CONFLICT (id) DO NOTHING;

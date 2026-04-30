-- ==========================================================
-- TANSIFY : RBAC (ROLE-BASED ACCESS CONTROL) SYSTEM
-- ==========================================================

-- 1. Create User Roles table
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'client', 'transitaire', 'employee')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- 2. Create helper function to check roles
CREATE OR REPLACE FUNCTION public.has_role(uid UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = uid AND role = role_name
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Create helper function to get all roles for a user
CREATE OR REPLACE FUNCTION public.get_user_roles(uid UUID)
RETURNS TEXT[] AS $$
BEGIN
  RETURN ARRAY(
    SELECT role FROM public.user_roles
    WHERE user_id = uid
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. INITIAL ADMIN SETUP (RUN THIS WITH YOUR DATA)
-- Replace the values below with your actual data from Supabase
DO $$
DECLARE
  my_user_id UUID := '898f8019-c22b-4da0-9f72-8702a533c13d'; -- UUID inséré !
  my_full_name TEXT := 'Administrateur Tansify';   -- Vous pouvez changer ce nom ici
  my_email TEXT := 'powerfold.officiel@gmail.com'; -- Email requis pour la contrainte NOT NULL
BEGIN
  -- Update/Insert profile with name, email and role
  INSERT INTO public.profiles (id, name, email, role, updated_at)
  VALUES (my_user_id, my_full_name, my_email, 'admin', NOW())
  ON CONFLICT (id) DO UPDATE 
  SET role = 'admin', name = my_full_name, email = my_email, updated_at = NOW();

  -- Assign admin role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (my_user_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END $$;

-- 5. UPDATE RLS POLICIES FOR ADMINS
-- We add an "OR has_role(auth.uid(), 'admin')" to existing policies for all critical tables

-- Profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to profiles" ON profiles;
CREATE POLICY "Admins have full access to profiles" ON profiles
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Companies
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to companies" ON companies;
CREATE POLICY "Admins have full access to companies" ON companies
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to orders" ON orders;
CREATE POLICY "Admins have full access to orders" ON orders
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Shipments
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to shipments" ON shipments;
CREATE POLICY "Admins have full access to shipments" ON shipments
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Reviews
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to reviews" ON reviews;
CREATE POLICY "Admins have full access to reviews" ON reviews
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Messages
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to messages" ON messages;
CREATE POLICY "Admins have full access to messages" ON messages
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Tickets
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to tickets" ON tickets;
CREATE POLICY "Admins have full access to tickets" ON tickets
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins have full access to notifications" ON notifications;
CREATE POLICY "Admins have full access to notifications" ON notifications
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Global Deny-all for user_roles itself, only admins can manage roles
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage roles" ON user_roles;
CREATE POLICY "Admins manage roles" ON user_roles
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users view own roles" ON user_roles;
CREATE POLICY "Users view own roles" ON user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ==========================================================
-- ADDITIONNAL SCHEMA FOR INVITATIONS AND MEMBER MANAGEMENT
-- ==========================================================

-- 1. ENUMS (If not exists)
DO $$ BEGIN
    CREATE TYPE invitation_status AS ENUM ('pending', 'accepted', 'declined', 'expired');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. INVITATIONS TABLE
CREATE TABLE IF NOT EXISTS invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'transitaire',
  country TEXT DEFAULT 'Sénégal',
  token TEXT UNIQUE NOT NULL,
  status invitation_status DEFAULT 'pending',
  invited_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PROFILES ENHANCEMENT
-- Add status and invitation_token to profiles if they don't exist
-- (This supports the fallback logic and member status tracking)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS invitation_token TEXT;

-- 4. SECURITY (RLS)
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- Invitations: Only company owners/admins can see and manage invitations for their company
DO $$ BEGIN
    -- Owners can view invitations for their company
    CREATE POLICY "Owners view company invitations" ON invitations 
    FOR SELECT USING (
      auth.uid() IN (SELECT owner_id FROM companies WHERE id = invitations.company_id)
      OR auth.uid() IN (SELECT id FROM profiles WHERE company_id = invitations.company_id AND role = 'transitaire')
    );

    -- Owners can create invitations
    CREATE POLICY "Owners create company invitations" ON invitations 
    FOR INSERT WITH CHECK (
      auth.uid() IN (SELECT owner_id FROM companies WHERE id = invitations.company_id)
      OR auth.uid() IN (SELECT id FROM profiles WHERE company_id = invitations.company_id AND role = 'transitaire')
    );

    -- Owners can update invitations
    CREATE POLICY "Owners update company invitations" ON invitations 
    FOR UPDATE USING (
      auth.uid() IN (SELECT owner_id FROM companies WHERE id = invitations.company_id)
    );

    -- Public access to individual invitation by token (needed for AcceptInvitation page)
    CREATE POLICY "Public view invitation by token" ON invitations 
    FOR SELECT USING (status = 'pending');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 5. INDEXES
CREATE INDEX IF NOT EXISTS idx_inv_token ON invitations(token);
CREATE INDEX IF NOT EXISTS idx_inv_email ON invitations(email);
CREATE INDEX IF NOT EXISTS idx_inv_company ON invitations(company_id);
CREATE INDEX IF NOT EXISTS idx_prof_inv_token ON profiles(invitation_token);

-- 6. AUTOMATION
-- Trigger for updated_at on invitations
DROP TRIGGER IF EXISTS set_invitations_up ON invitations;
CREATE TRIGGER set_invitations_up BEFORE UPDATE ON invitations FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- 7. REALTIME
-- Add to publication if it exists
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE invitations;
EXCEPTION WHEN others THEN null; END $$;

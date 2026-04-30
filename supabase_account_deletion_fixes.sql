-- ==========================================================
-- TANSify : ACCOUNT DELETION & CASCADING FIXES
-- ==========================================================

-- This script adds ON DELETE CASCADE to foreign keys to allow
-- smooth account deletion without foreign key violations.

-- 1. FIX ORDERS (client_id)
ALTER TABLE IF EXISTS orders 
DROP CONSTRAINT IF EXISTS orders_client_id_fkey,
ADD CONSTRAINT orders_client_id_fkey 
FOREIGN KEY (client_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- 2. FIX TICKETS (user_id)
-- Note: tickets already has ON DELETE CASCADE from previous scripts, but let's be sure
ALTER TABLE IF EXISTS tickets
DROP CONSTRAINT IF EXISTS tickets_user_id_fkey,
ADD CONSTRAINT tickets_user_id_fkey
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 3. FIX REVIEWS (client_id)
ALTER TABLE IF EXISTS reviews
DROP CONSTRAINT IF EXISTS reviews_client_id_fkey,
ADD CONSTRAINT reviews_client_id_fkey
FOREIGN KEY (client_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- 4. FIX MESSAGES (sender_id and receiver_id)
ALTER TABLE IF EXISTS messages
DROP CONSTRAINT IF EXISTS messages_sender_id_fkey,
ADD CONSTRAINT messages_sender_id_fkey
FOREIGN KEY (sender_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE IF EXISTS messages
DROP CONSTRAINT IF EXISTS messages_receiver_id_fkey,
ADD CONSTRAINT messages_receiver_id_fkey
FOREIGN KEY (receiver_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 5. FIX NOTIFICATIONS (already usually CASCADE, but double check)
ALTER TABLE IF EXISTS notifications
DROP CONSTRAINT IF EXISTS notifications_user_id_fkey,
ADD CONSTRAINT notifications_user_id_fkey
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 6. FIX TRANSACTIONS
ALTER TABLE IF EXISTS transactions
DROP CONSTRAINT IF EXISTS transactions_user_id_fkey,
ADD CONSTRAINT transactions_user_id_fkey
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 7. FIX INVITATIONS (invited_by)
ALTER TABLE IF EXISTS invitations
DROP CONSTRAINT IF EXISTS invitations_invited_by_fkey,
ADD CONSTRAINT invitations_invited_by_fkey
FOREIGN KEY (invited_by) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 8. FIX INVITATIONS (company_id)
ALTER TABLE IF EXISTS invitations
DROP CONSTRAINT IF EXISTS invitations_company_id_fkey,
ADD CONSTRAINT invitations_company_id_fkey
FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;

-- 9. FIX COMPANIES (owner_id)
-- We don't necessarily want blindly cascading company deletion if there are other members,
-- But for a simple account deletion, it's often preferred. 
-- However, the React code already handles this check. 
-- We'll just SET NULL or stay as is, but ON DELETE CASCADE is usually what users expect for "delete my account".
-- Let's stick with what the user requested: Account deletion.
ALTER TABLE IF EXISTS companies
DROP CONSTRAINT IF EXISTS companies_owner_id_fkey,
ADD CONSTRAINT companies_owner_id_fkey
FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE SET NULL;

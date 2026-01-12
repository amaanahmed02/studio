-- This script drops the function and trigger responsible for automatic user profile creation.
-- This is necessary to prevent database errors during signup, as the logic is now handled in the application code.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user;

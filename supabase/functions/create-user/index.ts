
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  // This is needed if you're planning to invoke your function from a browser.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    } });
  }

  try {
    const { record: authUser, table, type } = await req.json();

    // The function is only designed to handle inserts on auth.users
    if (table !== 'users' || type !== 'INSERT' || !authUser) {
      return new Response(JSON.stringify({ message: 'Invalid trigger data' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Create the user's profile in the public.profiles table.
    const { error: profileError } = await supabaseAdmin.from('profiles').insert({
      id: authUser.id,
      email: authUser.email,
      name: authUser.raw_user_meta_data?.name,
      role: authUser.raw_user_meta_data?.role,
      institution: authUser.raw_user_meta_data?.institution,
      department: authUser.raw_user_meta_data?.department,
      // Set default academic info
      academicYear: '2024-2025',
      session: 'Odd',
      semester: '1'
    });

    if (profileError) {
      console.error('Error creating profile:', profileError);
      throw profileError;
    }

    // 2. If the user is a student, create a corresponding record in the students table.
    if (authUser.raw_user_meta_data?.role === 'Student') {
      const { error: studentError } = await supabaseAdmin.from('students').insert({
        userId: authUser.id,
        email: authUser.email,
        name: authUser.raw_user_meta_data?.name,
        rollNo: authUser.raw_user_meta_data?.registerNumber,
        institution: authUser.raw_user_meta_data?.institution,
        department: authUser.raw_user_meta_data?.department,
        academicYear: '2024-2025',
        session: 'Odd',
        semester: '1'
      });

      if (studentError) {
        console.error('Error creating student record:', studentError);
        // If this fails, we should ideally roll back the profile creation.
        // For simplicity, we'll just throw the error.
        throw studentError;
      }
    }

    return new Response(JSON.stringify({ message: 'User profile created successfully.' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

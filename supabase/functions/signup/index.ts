
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

// This function handles the entire signup process atomically.
Deno.serve(async (req) => {
  // 1. Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { email, password, name, role, institution, department, registerNumber } = await req.json();

    // 2. Create a standard Supabase client to sign up the user.
    // This is necessary to get the authorization context from the original request.
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );
    
    // 3. Create the new user in Supabase Auth using the standard signUp method.
    // This correctly handles password hashing and email verification flow.
    // We add `data` to ensure we can control confirmation behavior if needed.
    const { data: { user }, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      throw new Error(`Auth error: ${authError.message}`);
    }
    if (!user) {
      throw new Error('User creation failed, user object was not returned.');
    }

    // 4. Now, create a Supabase admin client to insert profile data, bypassing RLS.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 5. Insert the user's profile into the public.profiles table.
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: user.id,
        name,
        email,
        role,
        institution,
        department,
      });

    if (profileError) {
      // If profile insertion fails, delete the auth user to keep things clean.
      await supabaseAdmin.auth.admin.deleteUser(user.id);
      throw new Error(`Profile creation error: ${profileError.message}`);
    }

    // 6. If the user is a student, create a corresponding record in the public.students table.
    if (role === 'Student' && registerNumber) {
      const { error: studentError } = await supabaseAdmin
        .from('students')
        .insert({
          "userId": user.id,
          rollNo: registerNumber,
          name,
          email,
          institution,
          department,
          // Set sensible defaults for fields not in the signup form
          academicYear: '2024-2025', 
          session: 'Odd',
          semester: '1'
        });

      if (studentError) {
        // Clean up if student record creation fails
        await supabaseAdmin.auth.admin.deleteUser(user.id); // This will cascade delete the profile
        throw new Error(`Student record creation error: ${studentError.message}`);
      }
    }
    
    // 7. Success
    return new Response(JSON.stringify({ message: 'User created successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (err) {
    // Log the actual error to the function logs for better debugging
    console.error('Error in signup function:', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

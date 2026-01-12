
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

    // 2. Create a Supabase admin client to bypass RLS.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 3. Create the new user in Supabase Auth.
    // Supabase automatically handles the check for an existing user in auth.users.
    const { data: { user }, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm user for this app's flow.
    });

    if (authError) {
      // This will catch if the user already exists in auth.users
      throw new Error(`Auth error: ${authError.message}`);
    }
    if (!user) {
      throw new Error('User creation failed, user object was not returned.');
    }

    // 4. Insert the user's profile into the public.profiles table.
    // ON CONFLICT DO NOTHING makes this step resilient. If a profile somehow already exists,
    // it won't throw an error and will just continue.
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: user.id,
        name,
        email,
        role,
        institution,
        department,
      })
      .onConflict('id')
      .doNothing();

    if (profileError) {
      // If profile insertion fails for any other reason, delete the auth user to keep things clean.
      await supabaseAdmin.auth.admin.deleteUser(user.id);
      throw new Error(`Profile creation error: ${profileError.message}`);
    }

    // 5. If the user is a student, create a corresponding record in the public.students table.
    if (role === 'Student' && registerNumber) {
      const { error: studentError } = await supabaseAdmin
        .from('students')
        .insert({
          userId: user.id,
          rollNo: registerNumber,
          name,
          email,
          institution,
          department,
          // You might need to add academicYear, session, semester if they are required and available
        });

      if (studentError) {
        // Clean up if student record creation fails
        await supabaseAdmin.auth.admin.deleteUser(user.id); // This will cascade delete the profile
        throw new Error(`Student record creation error: ${studentError.message}`);
      }
    }
    
    // 6. Success
    return new Response(JSON.stringify({ message: 'User created successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

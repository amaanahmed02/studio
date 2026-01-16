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

    // 2. Create a Supabase admin client. This is necessary to create users and bypass RLS.
    // Always use environment variables for sensitive data.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 3. Check if user already exists. We check the profiles table for this.
    const { data: existingUser } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      return new Response(JSON.stringify({ error: 'A user with this email already exists.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400, // Bad Request is appropriate here.
      });
    }

    // 4. Create the new user in Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm user for simplicity. For production, set to false and handle email verification.
    });

    if (authError) {
      // This will catch issues like weak passwords.
      throw new Error(`Auth error: ${authError.message}`);
    }
    if (!authData || !authData.user) {
      throw new Error('User creation failed, but no specific auth error was returned.');
    }
    const user = authData.user;


    // 5. Insert the user's profile into the public.profiles table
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
      // If profile insertion fails, we should delete the created auth user to keep things clean.
      await supabaseAdmin.auth.admin.deleteUser(user.id);
      throw new Error(`Profile creation error: ${profileError.message}`);
    }

    // 6. If the user is a student, create a corresponding record in the public.students table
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
    console.error('Error in create-user function:', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

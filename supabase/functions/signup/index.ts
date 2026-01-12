
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  // This is needed if you're planning to invoke your function from a browser.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { email, password, name, role, institution, department, registerNumber } = await req.json();

    // Create a Supabase client with the Service Role Key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // 1. Check if user already exists
    const { data: existingUser, error: getUserError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', email)
      .single();

    if (getUserError && getUserError.code !== 'PGRST116') { // PGRST116: "Object not found"
      throw new Error(`Error checking for existing user: ${getUserError.message}`);
    }

    if (existingUser) {
      return new Response(JSON.stringify({ error: 'A user with this email already exists.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    // 2. Create the user in auth.users
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Set to true to send a confirmation email
    });

    if (authError) {
      throw new Error(`Authentication error: ${authError.message}`);
    }
    
    if (!authData.user) {
        throw new Error("User creation was successful but no user object was returned.");
    }

    const userId = authData.user.id;

    // 3. Create the profile in public.profiles
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: userId,
        name,
        role,
        institution,
        department,
        email,
      });

    if (profileError) {
      // If profile creation fails, we should delete the auth user to avoid orphaned users
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error(`Database (profile) error: ${profileError.message}`);
    }

    // 4. If the user is a student, create an entry in the students table
    if (role === 'Student') {
      if (!registerNumber) {
        await supabaseAdmin.auth.admin.deleteUser(userId);
        throw new Error("Register number is required for student role.");
      }
      const { error: studentError } = await supabaseAdmin
        .from('students')
        .insert({
          userId: userId,
          rollNo: registerNumber,
          name,
          email,
          institution,
          department,
          academicYear: '', // These are set later via global filters, not at signup
          session: '',
          semester: '',
        });
      
      if (studentError) {
        // If student record creation fails, delete both the profile and the auth user
        await supabaseAdmin.from('profiles').delete().eq('id', userId);
        await supabaseAdmin.auth.admin.deleteUser(userId);
        throw new Error(`Database (student) error: ${studentError.message}`);
      }
    }

    return new Response(JSON.stringify({ message: 'User created successfully.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 201,
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

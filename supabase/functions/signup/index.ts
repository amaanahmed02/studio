
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

// This function handles the entire signup process atomically using admin privileges.
Deno.serve(async (req) => {
  // 1. Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { email, password, name, role, institution, department, registerNumber } = await req.json();

    // 2. Create a Supabase admin client to perform all operations.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 3. Create the new user in Supabase Auth using the admin client.
    const { data, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Assumes "Enable email confirmations" is OFF in your Supabase Auth settings for dev.
      user_metadata: { name: name }
    });

    // 4. Safely handle the response from user creation.
    if (authError) {
      // If user already exists, authError.message will contain "User already registered" or similar.
      throw new Error(`Auth error: ${authError.message}`);
    }
    if (!data || !data.user) {
      // This is an unexpected state.
      throw new Error('User creation failed, user object was not returned.');
    }
    // Now it's safe to get the user.
    const user = data.user;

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
    // Return a descriptive error in the response body.
    // The client-side code is set up to display this message in the toast.
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      // Use 400 for client errors (like duplicate email) and 500 for true server errors.
      status: err.message.includes('Auth error') ? 400 : 500,
    });
  }
});

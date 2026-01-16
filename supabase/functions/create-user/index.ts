import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { email, password, name, role, institution, department, registerNumber } = await req.json();

    // Input validation
    if (!email || !password || !name || !role || !institution || !department) {
      throw new Error("Missing required fields: email, password, name, role, institution, department are all required.");
    }
    if (role === 'Student' && !registerNumber) {
      throw new Error("Missing required field: registerNumber is required for students.");
    }

    // Create a Supabase admin client to perform all operations.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Create the new user in Supabase Auth using the admin client.
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm the user
      user_metadata: { name: name }
    });

    // Safely handle the response from user creation.
    if (authError) {
      throw new Error(`Auth error: ${authError.message}`);
    }
    if (!authData || !authData.user) {
      throw new Error('User creation failed, but no error was returned from Supabase.');
    }
    
    const user = authData.user;

    // 2. Insert the user's profile into the public.profiles table.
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

    // 3. If the user is a student, create a corresponding record in the public.students table.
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
          // Set sensible defaults
          academicYear: '2024-2025', 
          session: 'Odd',
          semester: '1'
        });

      if (studentError) {
        // Clean up if student record creation fails
        await supabaseAdmin.auth.admin.deleteUser(user.id);
        throw new Error(`Student record creation error: ${studentError.message}`);
      }
    }
    
    // 4. Success
    return new Response(JSON.stringify({ message: 'User created successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (err) {
    // Log the actual error to the function logs for better debugging
    console.error('Error in create-user function:', err.message);
    
    // Return a descriptive error in the response body.
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      // Use 400 for client errors (like duplicate email) and 500 for true server errors.
      status: err.message.includes('Auth error') ? 400 : 500,
    });
  }
});

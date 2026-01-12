
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.44.4';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  // This is needed if you're planning to invoke your function from a browser.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { name, email, password, role, institution, department, registerNumber } = await req.json();

    // Enforce supabase auth admin client for user creation
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );
    
    // First, create the user in the auth schema
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Set to true to auto-confirm the user
      user_metadata: { name: name }
    });

    if (authError) {
      // Check for a specific error when the user already exists.
      if (authError.message.includes('User already exists')) {
        return new Response(JSON.stringify({ error: 'A user with this email already exists.' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 409, // Conflict
        });
      }
      throw authError;
    }

    const userId = authData.user.id;

    // Next, insert the profile into the public profiles table
    const profileData = {
      id: userId,
      name,
      email,
      role,
      institution,
      department,
    };
    
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert(profileData);
      
    if (profileError) {
      // If profile insertion fails, we should clean up and delete the auth user
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw profileError;
    }
    
    // If the role is 'Student', also create an entry in the 'students' table
    if (role === 'Student' && registerNumber) {
        const studentData = {
            userId: userId,
            name: name,
            rollNo: registerNumber,
            email: email,
            institution: institution,
            department: department,
            // You must set these based on your logic, for now, they are hardcoded placeholders
            academicYear: '2024-2025', 
            session: 'Odd',
            semester: '1'
        };

        const { error: studentError } = await supabaseAdmin
            .from('students')
            .insert(studentData);
            
        if (studentError) {
            // If student profile creation fails, clean up both profile and auth user
            await supabaseAdmin.from('profiles').delete().eq('id', userId);
            await supabaseAdmin.auth.admin.deleteUser(userId);
            throw studentError;
        }
    }

    return new Response(JSON.stringify({ message: 'User created successfully' }), {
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

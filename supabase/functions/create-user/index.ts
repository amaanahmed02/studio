
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Define the shape of the incoming signup data
interface SignupData {
  email: string;
  password: string;
  name: string;
  role: 'Admin' | 'Student' | 'Faculty';
  institution: string;
  department: string;
  registerNumber?: string;
}

serve(async (req) => {
  // 1. Validate the request and API keys
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const service_role_key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const supabase_url = Deno.env.get('SUPABASE_URL');

  if (!service_role_key || !supabase_url) {
    return new Response(JSON.stringify({ error: 'Missing environment variables' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // 2. Initialize the Supabase client with the service role
  const supabaseAdmin = createClient(supabase_url, service_role_key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  try {
    const userData: SignupData = await req.json();

    // 3. Create the user in the auth schema
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true, // Set to true to bypass email confirmation for this flow
    });

    if (authError) {
      console.error('Auth Error:', authError.message);
      return new Response(JSON.stringify({ error: `Authentication error: ${authError.message}` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    const newAuthUser = authData.user;
    if (!newAuthUser) {
        throw new Error("User creation failed in auth schema.");
    }

    // 4. Insert the profile into the public.profiles table
    const { error: profileError } = await supabaseAdmin.from('profiles').insert({
      id: newAuthUser.id,
      email: userData.email,
      name: userData.name,
      role: userData.role,
      institution: userData.institution,
      department: userData.department,
      academicYear: '2024-2025',
      session: 'Odd',
      semester: '1',
    });

    if (profileError) {
      console.error('Profile Error:', profileError.message);
      // If profile creation fails, we should delete the user we just created to keep things clean.
      await supabaseAdmin.auth.admin.deleteUser(newAuthUser.id);
      return new Response(JSON.stringify({ error: `Profile creation error: ${profileError.message}` }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    // 5. If the user is a student, insert their record into the public.students table
    if (userData.role === 'Student' && userData.registerNumber) {
        const { error: studentError } = await supabaseAdmin.from('students').insert({
            userId: newAuthUser.id,
            email: userData.email,
            name: userData.name,
            rollNo: userData.registerNumber,
            institution: userData.institution,
            department: userData.department,
            academicYear: '2024-2025',
            session: 'Odd',
            semester: '1',
        });
        
        if (studentError) {
          console.error('Student Record Error:', studentError.message);
          // Clean up auth user and profile if student record fails
          await supabaseAdmin.auth.admin.deleteUser(newAuthUser.id);
          // The profile will cascade delete if the user is deleted
          return new Response(JSON.stringify({ error: `Student record creation error: ${studentError.message}` }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          });
        }
    }
    
    // 6. Return a success response
    return new Response(JSON.stringify({ message: 'User created successfully' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

// supabase/functions/create-user/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Define CORS headers directly in the function
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// This interface defines the expected shape of the data from the signup form
interface SignupData {
  email: string;
  password: string;
  name: string;
  institution: string;
  department: string;
  role: 'Student' | 'Faculty';
  registerNumber?: string;
}

// Main function that handles the request
serve(async (req: Request) => {
  // Handle preflight OPTIONS request for CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body: SignupData = await req.json();
    const { email, password, name, institution, department, role, registerNumber } = body;

    // Validate required fields
    if (!email || !password || !name || !institution || !department || !role) {
        return new Response(JSON.stringify({ error: 'Missing required fields.' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        });
    }

    // Create a Supabase client with the service_role key to bypass RLS
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Create the user in the auth system
    const { data: { user }, error: authError } = await supabaseAdmin.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          name: name,
          role: role,
        }
      }
    });

    if (authError) {
        if (authError.message.includes('User already registered')) {
             return new Response(JSON.stringify({ error: 'A user with this email already exists.' }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 409, // Conflict
            });
        }
      throw authError;
    }
    
    if (!user) {
        throw new Error("User creation failed, but no specific auth error was thrown.")
    }

    // 2. Insert the user's profile into the `profiles` table
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: user.id,
        email: user.email,
        name: name,
        role: role,
        institution: institution,
        department: department,
        // Provide default empty strings instead of null
        academicYear: '',
        session: '',
        semester: '',
      });

    if (profileError) throw profileError;

    // 3. If the user is a student, insert them into the `students` table
    if (role === 'Student' && registerNumber) {
      const { error: studentError } = await supabaseAdmin
        .from('students')
        .insert({
            userId: user.id, // Link to the auth user
            name: name,
            rollNo: registerNumber,
            email: user.email,
            institution: institution,
            department: department,
            // Match the same default empty strings
            academicYear: '',
            session: '',
            semester: '',
        });

      if (studentError) throw studentError;
    }

    // Return a success response
    return new Response(JSON.stringify({ message: 'User created successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 201,
    })

  } catch (error) {
    // Handle any errors that occur during the process
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})

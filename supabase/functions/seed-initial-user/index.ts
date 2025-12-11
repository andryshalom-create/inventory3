import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    console.log('Checking for initial Marco user...');

    // Check if Marco user already exists
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', 'marco@admin.com')
      .maybeSingle();

    if (existingProfile) {
      console.log('Marco user already exists');
      return new Response(
        JSON.stringify({ message: 'Usuario Marco ya existe', exists: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Marco user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: 'marco@admin.com',
      password: 'Solmedium10',
      email_confirm: true,
      user_metadata: {
        display_name: 'Marco'
      }
    });

    if (authError) {
      console.error('Error creating Marco user:', authError);
      throw authError;
    }

    const userId = authData.user.id;
    console.log(`Marco user created with ID: ${userId}`);

    // Set superuser role
    const { error: roleError } = await supabaseAdmin
      .from('user_roles')
      .update({ role: 'superuser' })
      .eq('user_id', userId);

    if (roleError) {
      console.error('Error setting superuser role:', roleError);
    }

    console.log('Marco user created successfully as superuser');

    return new Response(
      JSON.stringify({ success: true, userId, message: 'Usuario Marco creado como superuser' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in seed-initial-user:', error);
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

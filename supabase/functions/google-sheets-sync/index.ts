import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SheetData {
  values: string[][];
}

interface Workspace {
  id: string;
  name: string;
  projects: Project[];
  createdAt: Date;
}

interface Project {
  id: string;
  name: string;
  versions: Version[];
  createdAt: Date;
}

interface Version {
  id: string;
  name: string;
  components: Component[];
  createdAt: Date;
}

interface Component {
  id: string;
  description: string;
  designator: string;
  mfgPn: string;
  labStock: number;
  rowIndex: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { action, sheetId, serviceAccountKey, row, newValue } = await req.json();
    
    console.log(`Google Sheets action: ${action}`);

    // Get active config from database if not provided
    let activeSheetId = sheetId;
    let activeServiceKey = serviceAccountKey;
    
    if (!activeSheetId) {
      const { data: config } = await supabaseAdmin
        .from('google_sheets_config')
        .select('*')
        .eq('is_active', true)
        .maybeSingle();
      
      if (config) {
        activeSheetId = config.sheet_id;
        activeServiceKey = config.service_account_key;
      }
    }

    if (!activeSheetId) {
      return new Response(
        JSON.stringify({ error: 'No hay configuración de Google Sheets activa' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // For now, we'll use Google Sheets API v4 with API key or service account
    const apiKey = Deno.env.get('GOOGLE_SHEETS_API_KEY');
    
    if (action === 'test') {
      // Test connection by fetching sheet metadata
      const metadataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeSheetId}?key=${apiKey}`;
      
      const response = await fetch(metadataUrl);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'No se pudo acceder al documento');
      }
      
      const metadata = await response.json();
      const sheetCount = metadata.sheets?.length || 0;
      
      console.log(`Test successful: Found ${sheetCount} sheets`);
      
      return new Response(
        JSON.stringify({ success: true, sheetCount, title: metadata.properties?.title }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'sync') {
      // Get all sheets
      const metadataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeSheetId}?key=${apiKey}`;
      const metaResponse = await fetch(metadataUrl);
      
      if (!metaResponse.ok) {
        throw new Error('No se pudo acceder al documento');
      }
      
      const metadata = await metaResponse.json();
      const sheets = metadata.sheets || [];
      
      const workspaces: Workspace[] = [];
      
      for (const sheet of sheets) {
        const sheetName = sheet.properties?.title;
        if (!sheetName) continue;
        
        // Fetch sheet data
        const dataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeSheetId}/values/${encodeURIComponent(sheetName)}?key=${apiKey}`;
        const dataResponse = await fetch(dataUrl);
        
        if (!dataResponse.ok) continue;
        
        const sheetData: SheetData = await dataResponse.json();
        const rows = sheetData.values || [];
        
        // Parse rows into components grouped by project/version
        const projectMap = new Map<string, Map<string, Component[]>>();
        
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.length < 11) continue;
          
          // Column K (index 10) contains "Project / Version"
          const projectVersion = row[10] || '';
          const parts = projectVersion.split('/').map(s => s.trim());
          
          const projectName = parts[0] || 'Sin Proyecto';
          const versionName = parts[1] || 'v1.0';
          
          const description = row[1] || ''; // Column B
          const designator = row[2] || '';  // Column C
          const mfgPn = row[4] || '';       // Column E
          const labStock = parseInt(row[7] || '0', 10) || 0; // Column H
          
          if (!description && !designator && !mfgPn) continue;
          
          const component: Component = {
            id: crypto.randomUUID(),
            description,
            designator,
            mfgPn,
            labStock,
            rowIndex: i + 1 // 1-based for Google Sheets API
          };
          
          if (!projectMap.has(projectName)) {
            projectMap.set(projectName, new Map());
          }
          
          const versionMap = projectMap.get(projectName)!;
          if (!versionMap.has(versionName)) {
            versionMap.set(versionName, []);
          }
          
          versionMap.get(versionName)!.push(component);
        }
        
        // Build workspace structure
        const projects: Project[] = [];
        
        for (const [projectName, versionMap] of projectMap) {
          const versions: Version[] = [];
          
          for (const [versionName, components] of versionMap) {
            versions.push({
              id: crypto.randomUUID(),
              name: versionName,
              components,
              createdAt: new Date()
            });
          }
          
          projects.push({
            id: crypto.randomUUID(),
            name: projectName,
            versions,
            createdAt: new Date()
          });
        }
        
        workspaces.push({
          id: crypto.randomUUID(),
          name: sheetName,
          projects,
          createdAt: new Date()
        });
      }
      
      console.log(`Sync complete: ${workspaces.length} workspaces`);
      
      return new Response(
        JSON.stringify({ success: true, workspaces }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'updateStock') {
      // Update a specific cell in Column H
      if (!row || newValue === undefined) {
        return new Response(
          JSON.stringify({ error: 'row y newValue son requeridos' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      // This requires write access - needs service account or OAuth
      // For now, return that this feature requires additional setup
      console.log(`Stock update requested: row ${row}, value ${newValue}`);
      
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'La actualización de stock requiere credenciales de escritura. Configura una Service Account.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Acción no válida' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in google-sheets-sync:', error);
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

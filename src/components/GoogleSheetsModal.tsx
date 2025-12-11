import { useState, useEffect } from 'react';
import { Sheet, Loader2, Link2, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useInventoryStore } from '@/store/inventory-store';

// Commenting out Supabase - now using local storage for config
// import { supabase } from '@/integrations/supabase/client';

// Local storage key for Google Sheets config
const SHEETS_CONFIG_KEY = 'componentlab-sheets-config';

interface SheetsConfig {
  sheetUrl: string;
  sheetId: string;
  serviceAccountKey?: string;
}

function getSheetsConfig(): SheetsConfig | null {
  try {
    const data = localStorage.getItem(SHEETS_CONFIG_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

function saveSheetsConfig(config: SheetsConfig) {
  localStorage.setItem(SHEETS_CONFIG_KEY, JSON.stringify(config));
}

interface GoogleSheetsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSync?: () => void;
}

export function GoogleSheetsModal({ open, onOpenChange, onSync }: GoogleSheetsModalProps) {
  const { toast } = useToast();
  const { canEdit } = useAuth();
  const { setWorkspaces } = useInventoryStore();
  
  const [sheetUrl, setSheetUrl] = useState('');
  const [sheetId, setSheetId] = useState('');
  const [serviceAccountKey, setServiceAccountKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  // Load saved config on open
  useEffect(() => {
    if (open) {
      const config = getSheetsConfig();
      if (config) {
        setSheetUrl(config.sheetUrl);
        setSheetId(config.sheetId);
        setServiceAccountKey(config.serviceAccountKey || '');
      }
    }
  }, [open]);

  // Extract sheet ID from URL
  const extractSheetId = (url: string) => {
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match) {
      setSheetId(match[1]);
    }
  };

  const handleUrlChange = (url: string) => {
    setSheetUrl(url);
    extractSheetId(url);
  };

  const handleTestConnection = async () => {
    if (!sheetId) {
      toast({
        title: 'ID requerido',
        description: 'Ingresa una URL o ID de Google Sheet válido',
        variant: 'destructive'
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      // Test using public CSV endpoint (read-only mode)
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv`;
      const response = await fetch(csvUrl);
      
      if (!response.ok) {
        throw new Error('No se puede acceder al documento. Asegúrate de que esté compartido públicamente.');
      }

      setTestResult('success');
      toast({
        title: 'Conexión exitosa',
        description: 'El documento es accesible (modo lectura)'
      });
    } catch (error: unknown) {
      setTestResult('error');
      const errorMessage = error instanceof Error ? error.message : 'Error de conexión';
      toast({
        title: 'Error de conexión',
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (!sheetId || !sheetUrl) {
      toast({
        title: 'Campos requeridos',
        description: 'URL e ID del documento son obligatorios',
        variant: 'destructive'
      });
      return;
    }

    setSaving(true);

    try {
      // Save config locally
      saveSheetsConfig({
        sheetUrl,
        sheetId,
        serviceAccountKey: serviceAccountKey || undefined
      });

      toast({
        title: 'Configuración guardada',
        description: 'La conexión con Google Sheets ha sido configurada localmente'
      });

      onOpenChange(false);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Error al guardar';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sheet className="h-5 w-5 text-success" />
            Conectar con Google Sheets
          </DialogTitle>
          <DialogDescription>
            Configura la conexión para sincronizar datos con Google Sheets.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="sheet-url">URL del Google Sheet</Label>
            <Input
              id="sheet-url"
              value={sheetUrl}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
            />
            <p className="text-xs text-muted-foreground">
              Pega la URL completa del documento de Google Sheets
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sheet-id">ID del Documento</Label>
            <Input
              id="sheet-id"
              value={sheetId}
              onChange={(e) => setSheetId(e.target.value)}
              placeholder="Se extrae automáticamente de la URL"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="service-key">
              Credenciales de Service Account (JSON)
            </Label>
            <Textarea
              id="service-key"
              value={serviceAccountKey}
              onChange={(e) => setServiceAccountKey(e.target.value)}
              placeholder='{"type": "service_account", ...}'
              rows={4}
              className="font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground">
              Opcional: Pega el JSON de credenciales para acceso a sheets privados
            </p>
          </div>

          {/* Test Connection Result */}
          {testResult && (
            <div className={cn(
              'flex items-center gap-2 p-3 rounded-lg text-sm',
              testResult === 'success' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
            )}>
              {testResult === 'success' ? (
                <>
                  <Check className="h-4 w-4" />
                  Conexión verificada correctamente
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4" />
                  Error al conectar - verifica los datos
                </>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={handleTestConnection}
            disabled={testing || !sheetId}
            className="gap-2"
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            Probar Conexión
          </Button>
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving || !sheetId}>
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Guardar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

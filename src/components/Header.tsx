import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, Zap, Sheet, RefreshCw, Users, LogOut } from 'lucide-react';
import { GlobalSearch } from './GlobalSearch';
import { ExcelImport } from './ExcelImport';
import { ExportButton } from './ExportButton';
import { HistoryPanel } from './HistoryPanel';
import { AddItemDialogs } from './AddItemDialogs';
import { AddComponentDialog } from './AddComponentDialog';
import { GoogleSheetsModal } from './GoogleSheetsModal';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useInventoryStore } from '@/store/inventory-store';

// Commenting out Supabase - Google Sheets sync now handled differently
// import { supabase } from '@/integrations/supabase/client';

export function Header() {
  const navigate = useNavigate();
  const { user, logout, isAdmin, canEdit } = useAuth();
  const { toast } = useToast();
  const { setWorkspaces } = useInventoryStore();
  
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSyncFromSheets = async () => {
    setSyncing(true);
    try {
      // For now, show a message that sync requires the Google Sheets modal
      // The actual sync happens through GoogleSheetsModal
      toast({
        title: 'Sincronización',
        description: 'Usa el botón "Google Sheets" para configurar y sincronizar'
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Error de sincronización';
      toast({
        title: 'Error al sincronizar',
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-20">
        <div className="h-full px-6 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Cpu className="h-8 w-8 text-primary" />
              <Zap className="h-3 w-3 text-warning absolute -top-0.5 -right-0.5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground tracking-tight">
                Component<span className="text-primary">Lab</span>
              </h1>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                Inventory Management
              </p>
            </div>
          </div>

          {/* Search */}
          <GlobalSearch />

          {/* Actions */}
          <div className="flex items-center gap-2">
            {canEdit() && (
              <>
                <AddItemDialogs />
                <AddComponentDialog />
              </>
            )}
            
            <div className="w-px h-6 bg-border mx-1" />
            
            {/* Google Sheets */}
            {canEdit() && (
              <>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={() => setSheetsModalOpen(true)}
                >
                  <Sheet className="h-4 w-4 text-success" />
                  Google Sheets
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={handleSyncFromSheets}
                  disabled={syncing}
                >
                  <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Sincronizando...' : 'Actualizar'}
                </Button>
              </>
            )}
            
            <div className="w-px h-6 bg-border mx-1" />
            
            <ExcelImport />
            <ExportButton />
            <HistoryPanel />
            
            <div className="w-px h-6 bg-border mx-1" />
            
            {/* Admin & User */}
            {isAdmin() && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-2"
                onClick={() => navigate('/admin-users')}
              >
                <Users className="h-4 w-4" />
                Usuarios
              </Button>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              {user?.displayName || user?.email?.split('@')[0]}
            </Button>
          </div>
        </div>
      </header>

      <GoogleSheetsModal 
        open={sheetsModalOpen} 
        onOpenChange={setSheetsModalOpen} 
      />
    </>
  );
}

import { Download, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useInventoryStore } from '@/store/inventory-store';
import { exportToExcel } from '@/lib/excel-parser';
import { useToast } from '@/hooks/use-toast';

export function ExportButton() {
  const { workspaces, selectedWorkspaceId, selectedProjectId } = useInventoryStore();
  const { toast } = useToast();

  const handleExportAll = () => {
    if (workspaces.length === 0) {
      toast({
        title: "Nothing to export",
        description: "No data available to export",
        variant: "destructive"
      });
      return;
    }

    const blob = exportToExcel(workspaces);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Export complete",
      description: "All workspaces exported to Excel"
    });
  };

  const handleExportCurrent = () => {
    const workspace = workspaces.find(w => w.id === selectedWorkspaceId);
    if (!workspace) {
      toast({
        title: "Nothing to export",
        description: "Please select a workspace first",
        variant: "destructive"
      });
      return;
    }

    const blob = exportToExcel([workspace]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.name}_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Export complete",
      description: `${workspace.name} exported to Excel`
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleExportAll}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Export All Workspaces
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportCurrent} disabled={!selectedWorkspaceId}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Export Current Workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

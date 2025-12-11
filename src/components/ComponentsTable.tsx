import { useState, useMemo } from 'react';
import { 
  Minus, 
  Plus, 
  Trash2, 
  Filter, 
  X, 
  ChevronDown,
  Package,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  EyeOff,
  Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInventoryStore } from '@/store/inventory-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import type { Component } from '@/types/inventory';

type SortColumn = 'description' | 'designator' | 'mfgPn' | 'labStock';
type SortDirection = 'asc' | 'desc';

export function ComponentsTable() {
  const {
    workspaces,
    selectedWorkspaceId,
    selectedProjectId,
    selectedVersionId,
    designatorFilter,
    setDesignatorFilter,
    updateComponentStock,
    removeComponent
  } = useInventoryStore();

  const { toast } = useToast();
  const [stockModal, setStockModal] = useState<{ componentId: string; currentStock: number } | null>(null);
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [stockAmount, setStockAmount] = useState(1);
  const [hideZeroStock, setHideZeroStock] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ componentId: string; name: string } | null>(null);

  // Get current version's components
  const { workspace, project, version, components } = useMemo(() => {
    const ws = workspaces.find(w => w.id === selectedWorkspaceId);
    const proj = ws?.projects.find(p => p.id === selectedProjectId);
    const ver = proj?.versions.find(v => v.id === selectedVersionId);
    return {
      workspace: ws,
      project: proj,
      version: ver,
      components: ver?.components || []
    };
  }, [workspaces, selectedWorkspaceId, selectedProjectId, selectedVersionId]);

  // Extract unique designators for filtering
  const uniqueDesignators = useMemo(() => {
    const designators = new Set<string>();
    components.forEach(c => {
      // Parse designators like "R1, R2, R3" or "C1"
      const parts = c.designator.split(',').map(d => d.trim());
      parts.forEach(d => {
        const match = d.match(/^([A-Z]+)/i);
        if (match) designators.add(match[1].toUpperCase());
      });
    });
    return Array.from(designators).sort();
  }, [components]);

  // Filter components by designator and zero stock
  const filteredComponents = useMemo(() => {
    let filtered = components;
    
    // Filter by zero stock
    if (hideZeroStock) {
      filtered = filtered.filter(c => c.labStock > 0);
    }
    
    // Filter by designator
    if (designatorFilter) {
      filtered = filtered.filter(c => 
        c.designator.toUpperCase().includes(designatorFilter.toUpperCase())
      );
    }
    
    return filtered;
  }, [components, designatorFilter, hideZeroStock]);

  // Sort components
  const sortedComponents = useMemo(() => {
    if (!sortColumn) return filteredComponents;
    
    return [...filteredComponents].sort((a, b) => {
      let comparison = 0;
      
      switch (sortColumn) {
        case 'description':
          comparison = (a.description || '').localeCompare(b.description || '');
          break;
        case 'designator':
          comparison = (a.designator || '').localeCompare(b.designator || '');
          break;
        case 'mfgPn':
          comparison = (a.mfgPn || '').localeCompare(b.mfgPn || '');
          break;
        case 'labStock':
          comparison = a.labStock - b.labStock;
          break;
      }
      
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [filteredComponents, sortColumn, sortDirection]);

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (column: SortColumn) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="h-3 w-3 ml-1 opacity-40" />;
    }
    return sortDirection === 'asc' 
      ? <ArrowUp className="h-3 w-3 ml-1 text-primary" />
      : <ArrowDown className="h-3 w-3 ml-1 text-primary" />;
  };

  const getStockClass = (stock: number) => {
    if (stock === 0) return 'stock-low';
    if (stock < 10) return 'stock-medium';
    return 'stock-good';
  };

  const handleQuickDeduct = (componentId: string, currentStock: number) => {
    if (currentStock <= 0) {
      toast({
        title: "Cannot deduct",
        description: "Stock is already at 0",
        variant: "destructive"
      });
      return;
    }
    updateComponentStock(selectedWorkspaceId!, selectedProjectId!, selectedVersionId!, componentId, -1);
    toast({
      title: "Stock updated",
      description: "Deducted 1 unit from stock"
    });
  };

  const handleQuickAdd = (componentId: string) => {
    updateComponentStock(selectedWorkspaceId!, selectedProjectId!, selectedVersionId!, componentId, 1);
    toast({
      title: "Stock updated",
      description: "Added 1 unit to stock"
    });
  };

  const handleBulkDeduct = () => {
    if (!stockModal) return;
    if (stockModal.currentStock < stockAmount) {
      toast({
        title: "Cannot deduct",
        description: "Not enough stock available",
        variant: "destructive"
      });
      return;
    }
    updateComponentStock(selectedWorkspaceId!, selectedProjectId!, selectedVersionId!, stockModal.componentId, -stockAmount);
    toast({
      title: "Stock updated",
      description: `Deducted ${stockAmount} units from stock`
    });
    setStockModal(null);
    setStockAmount(1);
  };

  const handleDelete = () => {
    if (!deleteDialog) return;
    removeComponent(
      selectedWorkspaceId!,
      selectedProjectId!,
      selectedVersionId!,
      deleteDialog.componentId,
      'current-user',
      'Current User'
    );
    toast({
      title: "Component removed",
      description: "Component moved to history"
    });
    setDeleteDialog(null);
  };

  if (!version) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center max-w-md px-4">
          <Package className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">No version selected</h3>
          <p className="text-muted-foreground text-sm">
            Select a version from the sidebar to view its components, or import an Excel file to get started.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      {/* Breadcrumb */}
      <div className="px-6 py-3 border-b border-border bg-muted/20">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-primary font-medium">{workspace?.name}</span>
          <ChevronDown className="h-3 w-3 rotate-[-90deg] text-muted-foreground" />
          <span className="text-warning font-medium">{project?.name}</span>
          <ChevronDown className="h-3 w-3 rotate-[-90deg] text-muted-foreground" />
          <span className="text-foreground">{version.name}</span>
          <span className="ml-auto text-muted-foreground">
            {filteredComponents.length} component{filteredComponents.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="px-6 py-3 border-b border-border flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Filter className="h-4 w-4" />
              {designatorFilter || 'Filter by Designator'}
              {designatorFilter && (
                <X 
                  className="h-3 w-3 ml-1 hover:text-destructive" 
                  onClick={(e) => { e.stopPropagation(); setDesignatorFilter(''); }}
                />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48 max-h-64 overflow-y-auto">
            <DropdownMenuItem onClick={() => setDesignatorFilter('')}>
              All Designators
            </DropdownMenuItem>
            {uniqueDesignators.map(d => (
              <DropdownMenuItem key={d} onClick={() => setDesignatorFilter(d)}>
                {d} ({components.filter(c => c.designator.toUpperCase().startsWith(d)).length})
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        
        {/* Hide Zero Stock Toggle */}
        <Button
          variant={hideZeroStock ? "default" : "outline"}
          size="sm"
          className="gap-2"
          onClick={() => setHideZeroStock(!hideZeroStock)}
        >
          {hideZeroStock ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {hideZeroStock ? 'Stock 0 oculto' : 'Ocultar stock 0'}
        </Button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="data-table">
          <thead className="sticky top-0 z-10">
            <tr>
              <th 
                className="w-[40%] cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort('description')}
              >
                <div className="flex items-center">
                  Description
                  {getSortIcon('description')}
                </div>
              </th>
              <th 
                className="w-[20%] cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort('designator')}
              >
                <div className="flex items-center">
                  Designator
                  {getSortIcon('designator')}
                </div>
              </th>
              <th 
                className="w-[20%] cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort('mfgPn')}
              >
                <div className="flex items-center">
                  MFG PN
                  {getSortIcon('mfgPn')}
                </div>
              </th>
              <th 
                className="w-[10%] text-center cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort('labStock')}
              >
                <div className="flex items-center justify-center">
                  Lab Stock
                  {getSortIcon('labStock')}
                </div>
              </th>
              <th className="w-[10%] text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredComponents.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-muted-foreground">
                  {designatorFilter 
                    ? `No components matching "${designatorFilter}"`
                    : 'No components in this version'
                  }
                </td>
              </tr>
            ) : (
              sortedComponents.map((component, idx) => (
                <tr 
                  key={component.id} 
                  className="animate-fade-in"
                  style={{ animationDelay: `${idx * 20}ms` }}
                >
                  <td>
                    <div className="max-w-md">
                      <p className="text-sm font-medium text-foreground truncate">
                        {component.description || '-'}
                      </p>
                      {component.manufacturer && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {component.manufacturer}
                        </p>
                      )}
                    </div>
                  </td>
                  <td>
                    <code className="font-mono text-sm text-primary/80">
                      {component.designator || '-'}
                    </code>
                  </td>
                  <td>
                    <code className="font-mono text-sm text-muted-foreground">
                      {component.mfgPn || '-'}
                    </code>
                  </td>
                  <td className="text-center">
                    <button
                      onClick={() => setStockModal({ componentId: component.id, currentStock: component.labStock })}
                      className={cn('stock-badge cursor-pointer hover:opacity-80 transition-opacity', getStockClass(component.labStock))}
                    >
                      {component.labStock}
                    </button>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleQuickDeduct(component.id, component.labStock)}
                        disabled={component.labStock <= 0}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-success hover:text-success hover:bg-success/10"
                        onClick={() => handleQuickAdd(component.id)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteDialog({ 
                          componentId: component.id, 
                          name: component.description || component.mfgPn 
                        })}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Stock Adjustment Modal */}
      <Dialog open={!!stockModal} onOpenChange={() => { setStockModal(null); setStockAmount(1); }}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              Current stock: <span className="font-mono font-medium text-foreground">{stockModal?.currentStock}</span>
            </p>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setStockAmount(Math.max(1, stockAmount - 1))}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min={1}
                value={stockAmount}
                onChange={(e) => setStockAmount(Math.max(1, parseInt(e.target.value) || 1))}
                className="text-center font-mono"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => setStockAmount(stockAmount + 1)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStockModal(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleBulkDeduct}>
              Deduct {stockAmount}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete component?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteDialog?.name}"? It will be moved to history where you can restore it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

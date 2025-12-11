import { useState } from 'react';
import { History, RotateCcw, Trash2, Package, FolderOpen, GitBranch, Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useInventoryStore } from '@/store/inventory-store';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function HistoryPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const { auditHistory, restoreFromHistory } = useInventoryStore();
  const { toast } = useToast();

  const deletedItems = auditHistory.filter(e => e.action === 'delete');

  const getIcon = (type: string) => {
    switch (type) {
      case 'workspace': return <Boxes className="h-4 w-4 text-primary" />;
      case 'project': return <FolderOpen className="h-4 w-4 text-warning" />;
      case 'version': return <GitBranch className="h-4 w-4 text-muted-foreground" />;
      case 'component': return <Package className="h-4 w-4 text-success" />;
      default: return <Trash2 className="h-4 w-4" />;
    }
  };

  const handleRestore = (entryId: string, itemName: string) => {
    restoreFromHistory(entryId);
    toast({
      title: "Restored",
      description: `"${itemName}" has been restored successfully`
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 relative">
          <History className="h-4 w-4" />
          History
          {deletedItems.length > 0 && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-[10px] text-destructive-foreground flex items-center justify-center">
              {deletedItems.length}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Deletion History
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {deletedItems.length === 0 ? (
            <div className="py-12 text-center">
              <Trash2 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">No deleted items</p>
              <p className="text-sm text-muted-foreground/60 mt-1">
                Deleted items will appear here for restoration
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {deletedItems.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 border border-border/50 hover:border-border transition-colors"
                >
                  {getIcon(entry.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{entry.itemName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={cn(
                        "text-xs px-1.5 py-0.5 rounded capitalize",
                        entry.type === 'workspace' && "bg-primary/20 text-primary",
                        entry.type === 'project' && "bg-warning/20 text-warning",
                        entry.type === 'version' && "bg-muted text-muted-foreground",
                        entry.type === 'component' && "bg-success/20 text-success"
                      )}>
                        {entry.type}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(entry.timestamp).toLocaleDateString()} at {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      by {entry.userName}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary hover:text-primary hover:bg-primary/10"
                    onClick={() => handleRestore(entry.id, entry.itemName)}
                  >
                    <RotateCcw className="h-4 w-4 mr-1" />
                    Restore
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

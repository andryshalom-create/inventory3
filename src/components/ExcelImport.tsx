import { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { parseExcelFile } from '@/lib/excel-parser';
import { useInventoryStore } from '@/store/inventory-store';
import { useToast } from '@/hooks/use-toast';

export function ExcelImport() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string; details?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setWorkspaces, workspaces } = useInventoryStore();
  const { toast } = useToast();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setResult(null);

    try {
      const buffer = await file.arrayBuffer();
      const parsedWorkspaces = parseExcelFile(buffer);

      if (parsedWorkspaces.length === 0) {
        setResult({
          success: false,
          message: 'No valid data found',
          details: 'The Excel file does not contain any valid components. Make sure Column K contains Project / Version information.'
        });
        return;
      }

      // Count totals
      let totalProjects = 0;
      let totalVersions = 0;
      let totalComponents = 0;

      for (const ws of parsedWorkspaces) {
        totalProjects += ws.projects.length;
        for (const proj of ws.projects) {
          totalVersions += proj.versions.length;
          for (const ver of proj.versions) {
            totalComponents += ver.components.length;
          }
        }
      }

      // Merge with existing workspaces or replace
      setWorkspaces([...workspaces, ...parsedWorkspaces]);

      setResult({
        success: true,
        message: 'Import successful!',
        details: `Imported ${parsedWorkspaces.length} workspace(s), ${totalProjects} project(s), ${totalVersions} version(s), and ${totalComponents} component(s).`
      });

      toast({
        title: "Import Complete",
        description: `Successfully imported ${totalComponents} components from ${file.name}`,
      });

    } catch (error) {
      console.error('Import error:', error);
      setResult({
        success: false,
        message: 'Import failed',
        details: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.xlsx')) {
      const input = fileInputRef.current;
      if (input) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        input.files = dataTransfer.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Upload className="h-4 w-4" />
          Import Excel
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Import Components from Excel
          </DialogTitle>
          <DialogDescription>
            Upload an Excel file (.xlsx) with multiple sheets. Each sheet will become a workspace.
          </DialogDescription>
        </DialogHeader>

        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-border hover:border-primary/50 rounded-lg p-8 text-center transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            onChange={handleFileSelect}
            className="hidden"
          />

          {isLoading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Processing file...</p>
            </div>
          ) : result ? (
            <div className="flex flex-col items-center gap-3">
              {result.success ? (
                <CheckCircle className="h-8 w-8 text-success" />
              ) : (
                <AlertCircle className="h-8 w-8 text-destructive" />
              )}
              <p className={`text-sm font-medium ${result.success ? 'text-success' : 'text-destructive'}`}>
                {result.message}
              </p>
              {result.details && (
                <p className="text-xs text-muted-foreground">{result.details}</p>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => { e.stopPropagation(); setResult(null); }}
                className="mt-2"
              >
                Import Another
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Drop Excel file here</p>
                <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-muted/30 rounded-lg p-3 text-xs text-muted-foreground">
          <p className="font-medium mb-1">Expected format:</p>
          <ul className="list-disc list-inside space-y-0.5">
            <li>Column B: Description</li>
            <li>Column C: Designator</li>
            <li>Column E: MFG PN</li>
            <li>Column H: Lab Stock</li>
            <li>Column K: Project / Version</li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}

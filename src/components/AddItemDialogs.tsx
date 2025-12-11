import { useState } from 'react';
import { Plus, FolderPlus, GitBranch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useInventoryStore } from '@/store/inventory-store';
import { useToast } from '@/hooks/use-toast';
import type { Workspace, Project, Version } from '@/types/inventory';

type DialogType = 'workspace' | 'project' | 'version';

export function AddItemDialogs() {
  const [dialogType, setDialogType] = useState<DialogType | null>(null);
  const [workspaceName, setWorkspaceName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [versionName, setVersionName] = useState('');
  const [selectedWsId, setSelectedWsId] = useState('');
  const [selectedProjId, setSelectedProjId] = useState('');

  const { 
    workspaces, 
    addWorkspace, 
    addProject, 
    addVersion,
    setSelectedWorkspace,
    setSelectedProject,
    setSelectedVersion
  } = useInventoryStore();
  const { toast } = useToast();

  const handleAddWorkspace = () => {
    if (!workspaceName.trim()) {
      toast({ title: "Please enter a name", variant: "destructive" });
      return;
    }
    const workspace: Workspace = {
      id: crypto.randomUUID(),
      name: workspaceName.trim(),
      projects: [],
      createdAt: new Date()
    };
    addWorkspace(workspace);
    setSelectedWorkspace(workspace.id);
    toast({ title: "Workspace created", description: `Created "${workspaceName}"` });
    setWorkspaceName('');
    setDialogType(null);
  };

  const handleAddProject = () => {
    if (!projectName.trim() || !selectedWsId) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    const project: Project = {
      id: crypto.randomUUID(),
      name: projectName.trim(),
      versions: [],
      createdAt: new Date()
    };
    addProject(selectedWsId, project);
    setSelectedWorkspace(selectedWsId);
    setSelectedProject(project.id);
    toast({ title: "Project created", description: `Created "${projectName}"` });
    setProjectName('');
    setSelectedWsId('');
    setDialogType(null);
  };

  const handleAddVersion = () => {
    if (!versionName.trim()) {
      toast({ title: "Por favor ingresa un nombre", variant: "destructive" });
      return;
    }
    if (!selectedWsId) {
      toast({ title: "Por favor selecciona un workspace", variant: "destructive" });
      return;
    }
    if (!selectedProjId) {
      toast({ title: "Por favor selecciona un proyecto", variant: "destructive" });
      return;
    }
    
    // Check for duplicate version name in the same project
    const selectedProject = selectedWorkspace?.projects.find(p => p.id === selectedProjId);
    const isDuplicate = selectedProject?.versions.some(
      v => v.name.toLowerCase() === versionName.trim().toLowerCase()
    );
    
    if (isDuplicate) {
      toast({ 
        title: "Versión duplicada", 
        description: `Ya existe una versión "${versionName}" en este proyecto`,
        variant: "destructive" 
      });
      return;
    }
    
    const version: Version = {
      id: crypto.randomUUID(),
      name: versionName.trim(),
      components: [],
      createdAt: new Date()
    };
    addVersion(selectedWsId, selectedProjId, version);
    setSelectedWorkspace(selectedWsId);
    setSelectedProject(selectedProjId);
    setSelectedVersion(version.id);
    toast({ title: "Versión creada", description: `Se creó "${versionName}"` });
    setVersionName('');
    setSelectedWsId('');
    setSelectedProjId('');
    setDialogType(null);
  };

  const selectedWorkspace = workspaces.find(w => w.id === selectedWsId);

  return (
    <div className="flex items-center gap-2">
      {/* Add Workspace */}
      <Dialog open={dialogType === 'workspace'} onOpenChange={(open) => setDialogType(open ? 'workspace' : null)}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Workspace
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>New Workspace</DialogTitle>
            <DialogDescription>Create a new workspace to organize your projects.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="ws-name">Workspace Name</Label>
              <Input
                id="ws-name"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder="e.g., Unergo, Zentrack"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)}>Cancel</Button>
            <Button onClick={handleAddWorkspace}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Project */}
      <Dialog open={dialogType === 'project'} onOpenChange={(open) => setDialogType(open ? 'project' : null)}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2" disabled={workspaces.length === 0}>
            <FolderPlus className="h-4 w-4" />
            Project
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>New Project</DialogTitle>
            <DialogDescription>Create a new project within a workspace.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Workspace</Label>
              <Select value={selectedWsId} onValueChange={setSelectedWsId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select workspace" />
                </SelectTrigger>
                <SelectContent>
                  {workspaces.map(ws => (
                    <SelectItem key={ws.id} value={ws.id}>{ws.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="proj-name">Project Name</Label>
              <Input
                id="proj-name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., SwappingStation"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)}>Cancel</Button>
            <Button onClick={handleAddProject}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Version */}
      <Dialog open={dialogType === 'version'} onOpenChange={(open) => setDialogType(open ? 'version' : null)}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2" disabled={workspaces.length === 0}>
            <GitBranch className="h-4 w-4" />
            Version
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>New Version</DialogTitle>
            <DialogDescription>Create a new version within a project.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Workspace</Label>
              <Select value={selectedWsId} onValueChange={(v) => { setSelectedWsId(v); setSelectedProjId(''); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select workspace" />
                </SelectTrigger>
                <SelectContent>
                  {workspaces.map(ws => (
                    <SelectItem key={ws.id} value={ws.id}>{ws.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={selectedProjId} onValueChange={setSelectedProjId} disabled={!selectedWsId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {selectedWorkspace?.projects.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ver-name">Version Name</Label>
              <Input
                id="ver-name"
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                placeholder="e.g., Breakout_V1R1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)}>Cancel</Button>
            <Button onClick={handleAddVersion}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

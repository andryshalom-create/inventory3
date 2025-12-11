import { useState } from 'react';
import { 
  Boxes, 
  FolderOpen, 
  GitBranch, 
  ChevronRight, 
  ChevronDown, 
  Plus, 
  Trash2,
  MoreHorizontal
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInventoryStore } from '@/store/inventory-store';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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

interface ExpandedState {
  [key: string]: boolean;
}

export function WorkspaceSidebar() {
  const {
    workspaces,
    selectedWorkspaceId,
    selectedProjectId,
    selectedVersionId,
    setSelectedWorkspace,
    setSelectedProject,
    setSelectedVersion,
    removeWorkspace,
    removeProject,
    removeVersion
  } = useInventoryStore();

  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [deleteDialog, setDeleteDialog] = useState<{
    type: 'workspace' | 'project' | 'version';
    id: string;
    name: string;
    parentIds?: { workspaceId?: string; projectId?: string };
  } | null>(null);

  const toggleExpanded = (id: string) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDelete = () => {
    if (!deleteDialog) return;
    
    const userId = 'current-user'; // Would come from auth context
    const userName = 'Current User';

    if (deleteDialog.type === 'workspace') {
      removeWorkspace(deleteDialog.id, userId, userName);
    } else if (deleteDialog.type === 'project' && deleteDialog.parentIds?.workspaceId) {
      removeProject(deleteDialog.parentIds.workspaceId, deleteDialog.id, userId, userName);
    } else if (deleteDialog.type === 'version' && deleteDialog.parentIds?.workspaceId && deleteDialog.parentIds?.projectId) {
      removeVersion(deleteDialog.parentIds.workspaceId, deleteDialog.parentIds.projectId, deleteDialog.id, userId, userName);
    }

    setDeleteDialog(null);
  };

  return (
    <div className="h-full flex flex-col bg-sidebar border-r border-sidebar-border">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <Boxes className="h-5 w-5 text-primary" />
          <h2 className="font-semibold text-sidebar-foreground">Inventory</h2>
        </div>
      </div>

      {/* Workspace List */}
      <div className="flex-1 overflow-y-auto py-2">
        {workspaces.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-sidebar-foreground/60">No workspaces yet</p>
            <p className="text-xs text-sidebar-foreground/40 mt-1">Import an Excel file to get started</p>
          </div>
        ) : (
          workspaces.map((workspace) => (
            <div key={workspace.id} className="animate-slide-in">
              {/* Workspace */}
              <div
                className={cn(
                  "flex items-center gap-1 px-3 py-2 mx-2 rounded-md cursor-pointer group transition-colors",
                  selectedWorkspaceId === workspace.id 
                    ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                    : "hover:bg-sidebar-accent/50 text-sidebar-foreground"
                )}
              >
                <button
                  onClick={() => toggleExpanded(workspace.id)}
                  className="p-0.5 hover:bg-sidebar-accent rounded"
                >
                  {expanded[workspace.id] ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                <Boxes className="h-4 w-4 text-primary" />
                <span
                  className="flex-1 text-sm font-medium truncate"
                  onClick={() => {
                    setSelectedWorkspace(workspace.id);
                    toggleExpanded(workspace.id);
                  }}
                >
                  {workspace.name}
                </span>
                <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100">
                  {workspace.projects.length}
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100">
                      <MoreHorizontal className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Plus className="h-4 w-4 mr-2" /> Add Project
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => setDeleteDialog({
                        type: 'workspace',
                        id: workspace.id,
                        name: workspace.name
                      })}
                    >
                      <Trash2 className="h-4 w-4 mr-2" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Projects */}
              {expanded[workspace.id] && workspace.projects.map((project) => (
                <div key={project.id} className="ml-4">
                  <div
                    className={cn(
                      "flex items-center gap-1 px-3 py-1.5 mx-2 rounded-md cursor-pointer group transition-colors",
                      selectedProjectId === project.id 
                        ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                        : "hover:bg-sidebar-accent/50 text-sidebar-foreground"
                    )}
                  >
                    <button
                      onClick={() => toggleExpanded(project.id)}
                      className="p-0.5 hover:bg-sidebar-accent rounded"
                    >
                      {expanded[project.id] ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      )}
                    </button>
                    <FolderOpen className="h-4 w-4 text-warning" />
                    <span
                      className="flex-1 text-sm truncate"
                      onClick={() => {
                        setSelectedWorkspace(workspace.id);
                        setSelectedProject(project.id);
                        toggleExpanded(project.id);
                      }}
                    >
                      {project.name}
                    </span>
                    <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100">
                      {project.versions.length}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100">
                          <MoreHorizontal className="h-3 w-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Plus className="h-4 w-4 mr-2" /> Add Version
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => setDeleteDialog({
                            type: 'project',
                            id: project.id,
                            name: project.name,
                            parentIds: { workspaceId: workspace.id }
                          })}
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* Versions */}
                  {expanded[project.id] && project.versions.map((version) => (
                    <div
                      key={version.id}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 mx-2 ml-8 rounded-md cursor-pointer group transition-colors",
                        selectedVersionId === version.id 
                          ? "bg-primary/20 text-primary" 
                          : "hover:bg-sidebar-accent/50 text-sidebar-foreground"
                      )}
                      onClick={() => {
                        setSelectedWorkspace(workspace.id);
                        setSelectedProject(project.id);
                        setSelectedVersion(version.id);
                      }}
                    >
                      <GitBranch className="h-3 w-3" />
                      <span className="flex-1 text-sm truncate">{version.name}</span>
                      <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100">
                        {version.components.length}
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100">
                            <MoreHorizontal className="h-3 w-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteDialog({
                                type: 'version',
                                id: version.id,
                                name: version.name,
                                parentIds: { workspaceId: workspace.id, projectId: project.id }
                              });
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteDialog?.type}?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteDialog?.name}"? This action will move it to the history where you can restore it later.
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

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Workspace, Project, Version, Component, AuditEntry, SearchResult } from '@/types/inventory';

interface InventoryState {
  workspaces: Workspace[];
  auditHistory: AuditEntry[];
  selectedWorkspaceId: string | null;
  selectedProjectId: string | null;
  selectedVersionId: string | null;
  searchQuery: string;
  designatorFilter: string;

  // Actions
  setWorkspaces: (workspaces: Workspace[]) => void;
  addWorkspace: (workspace: Workspace) => void;
  removeWorkspace: (workspaceId: string, userId: string, userName: string) => void;
  
  addProject: (workspaceId: string, project: Project) => void;
  removeProject: (workspaceId: string, projectId: string, userId: string, userName: string) => void;
  
  addVersion: (workspaceId: string, projectId: string, version: Version) => void;
  removeVersion: (workspaceId: string, projectId: string, versionId: string, userId: string, userName: string) => void;
  
  addComponent: (workspaceId: string, projectId: string, versionId: string, component: Component) => void;
  updateComponentStock: (workspaceId: string, projectId: string, versionId: string, componentId: string, delta: number) => void;
  removeComponent: (workspaceId: string, projectId: string, versionId: string, componentId: string, userId: string, userName: string) => void;
  
  setSelectedWorkspace: (id: string | null) => void;
  setSelectedProject: (id: string | null) => void;
  setSelectedVersion: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setDesignatorFilter: (filter: string) => void;
  
  restoreFromHistory: (entryId: string) => void;
  searchComponents: (query: string) => SearchResult[];
  
  getSelectedWorkspace: () => Workspace | undefined;
  getSelectedProject: () => Project | undefined;
  getSelectedVersion: () => Version | undefined;
}

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set, get) => ({
      workspaces: [],
      auditHistory: [],
      selectedWorkspaceId: null,
      selectedProjectId: null,
      selectedVersionId: null,
      searchQuery: '',
      designatorFilter: '',

      setWorkspaces: (workspaces) => set({ workspaces }),
      
      addWorkspace: (workspace) => set((state) => ({
        workspaces: [...state.workspaces, workspace]
      })),
      
      removeWorkspace: (workspaceId, userId, userName) => set((state) => {
        const workspace = state.workspaces.find(w => w.id === workspaceId);
        if (!workspace) return state;
        
        const entry: AuditEntry = {
          id: crypto.randomUUID(),
          type: 'workspace',
          action: 'delete',
          itemName: workspace.name,
          data: workspace,
          userId,
          userName,
          timestamp: new Date()
        };
        
        return {
          workspaces: state.workspaces.filter(w => w.id !== workspaceId),
          auditHistory: [...state.auditHistory, entry],
          selectedWorkspaceId: state.selectedWorkspaceId === workspaceId ? null : state.selectedWorkspaceId
        };
      }),
      
      addProject: (workspaceId, project) => set((state) => ({
        workspaces: state.workspaces.map(w => 
          w.id === workspaceId 
            ? { ...w, projects: [...w.projects, project] }
            : w
        )
      })),
      
      removeProject: (workspaceId, projectId, userId, userName) => set((state) => {
        const workspace = state.workspaces.find(w => w.id === workspaceId);
        const project = workspace?.projects.find(p => p.id === projectId);
        if (!project) return state;
        
        const entry: AuditEntry = {
          id: crypto.randomUUID(),
          type: 'project',
          action: 'delete',
          itemName: project.name,
          data: { workspaceId, project },
          userId,
          userName,
          timestamp: new Date()
        };
        
        return {
          workspaces: state.workspaces.map(w => 
            w.id === workspaceId 
              ? { ...w, projects: w.projects.filter(p => p.id !== projectId) }
              : w
          ),
          auditHistory: [...state.auditHistory, entry],
          selectedProjectId: state.selectedProjectId === projectId ? null : state.selectedProjectId
        };
      }),
      
      addVersion: (workspaceId, projectId, version) => set((state) => ({
        workspaces: state.workspaces.map(w => 
          w.id === workspaceId 
            ? {
                ...w,
                projects: w.projects.map(p =>
                  p.id === projectId
                    ? { ...p, versions: [...p.versions, version] }
                    : p
                )
              }
            : w
        )
      })),
      
      removeVersion: (workspaceId, projectId, versionId, userId, userName) => set((state) => {
        const workspace = state.workspaces.find(w => w.id === workspaceId);
        const project = workspace?.projects.find(p => p.id === projectId);
        const version = project?.versions.find(v => v.id === versionId);
        if (!version) return state;
        
        const entry: AuditEntry = {
          id: crypto.randomUUID(),
          type: 'version',
          action: 'delete',
          itemName: version.name,
          data: { workspaceId, projectId, version },
          userId,
          userName,
          timestamp: new Date()
        };
        
        return {
          workspaces: state.workspaces.map(w => 
            w.id === workspaceId 
              ? {
                  ...w,
                  projects: w.projects.map(p =>
                    p.id === projectId
                      ? { ...p, versions: p.versions.filter(v => v.id !== versionId) }
                      : p
                  )
                }
              : w
          ),
          auditHistory: [...state.auditHistory, entry],
          selectedVersionId: state.selectedVersionId === versionId ? null : state.selectedVersionId
        };
      }),
      
      addComponent: (workspaceId, projectId, versionId, component) => set((state) => ({
        workspaces: state.workspaces.map(w => 
          w.id === workspaceId 
            ? {
                ...w,
                projects: w.projects.map(p =>
                  p.id === projectId
                    ? {
                        ...p,
                        versions: p.versions.map(v =>
                          v.id === versionId
                            ? { ...v, components: [...v.components, component] }
                            : v
                        )
                      }
                    : p
                )
              }
            : w
        )
      })),
      
      updateComponentStock: (workspaceId, projectId, versionId, componentId, delta) => set((state) => ({
        workspaces: state.workspaces.map(w => 
          w.id === workspaceId 
            ? {
                ...w,
                projects: w.projects.map(p =>
                  p.id === projectId
                    ? {
                        ...p,
                        versions: p.versions.map(v =>
                          v.id === versionId
                            ? {
                                ...v,
                                components: v.components.map(c =>
                                  c.id === componentId
                                    ? { ...c, labStock: Math.max(0, c.labStock + delta) }
                                    : c
                                )
                              }
                            : v
                        )
                      }
                    : p
                )
              }
            : w
        )
      })),
      
      removeComponent: (workspaceId, projectId, versionId, componentId, userId, userName) => set((state) => {
        const workspace = state.workspaces.find(w => w.id === workspaceId);
        const project = workspace?.projects.find(p => p.id === projectId);
        const version = project?.versions.find(v => v.id === versionId);
        const component = version?.components.find(c => c.id === componentId);
        if (!component) return state;
        
        const entry: AuditEntry = {
          id: crypto.randomUUID(),
          type: 'component',
          action: 'delete',
          itemName: component.description || component.mfgPn,
          data: { workspaceId, projectId, versionId, component },
          userId,
          userName,
          timestamp: new Date()
        };
        
        return {
          workspaces: state.workspaces.map(w => 
            w.id === workspaceId 
              ? {
                  ...w,
                  projects: w.projects.map(p =>
                    p.id === projectId
                      ? {
                          ...p,
                          versions: p.versions.map(v =>
                            v.id === versionId
                              ? { ...v, components: v.components.filter(c => c.id !== componentId) }
                              : v
                          )
                        }
                      : p
                  )
                }
              : w
          ),
          auditHistory: [...state.auditHistory, entry]
        };
      }),
      
      setSelectedWorkspace: (id) => set({ selectedWorkspaceId: id, selectedProjectId: null, selectedVersionId: null }),
      setSelectedProject: (id) => set({ selectedProjectId: id, selectedVersionId: null }),
      setSelectedVersion: (id) => set({ selectedVersionId: id }),
      setSearchQuery: (query) => set({ searchQuery: query }),
      setDesignatorFilter: (filter) => set({ designatorFilter: filter }),
      
      restoreFromHistory: (entryId) => set((state) => {
        const entry = state.auditHistory.find(e => e.id === entryId);
        if (!entry || entry.action !== 'delete') return state;
        
        const data = entry.data as {
          workspaceId?: string;
          projectId?: string;
          versionId?: string;
          workspace?: Workspace;
          project?: Project;
          version?: Version;
          component?: Component;
        };
        
        let newWorkspaces = [...state.workspaces];
        
        if (entry.type === 'workspace' && data.workspace) {
          newWorkspaces.push(data.workspace as Workspace);
        } else if (entry.type === 'project' && data.workspaceId && data.project) {
          newWorkspaces = newWorkspaces.map(w =>
            w.id === data.workspaceId
              ? { ...w, projects: [...w.projects, data.project as Project] }
              : w
          );
        } else if (entry.type === 'version' && data.workspaceId && data.projectId && data.version) {
          newWorkspaces = newWorkspaces.map(w =>
            w.id === data.workspaceId
              ? {
                  ...w,
                  projects: w.projects.map(p =>
                    p.id === data.projectId
                      ? { ...p, versions: [...p.versions, data.version as Version] }
                      : p
                  )
                }
              : w
          );
        } else if (entry.type === 'component' && data.workspaceId && data.projectId && data.versionId && data.component) {
          newWorkspaces = newWorkspaces.map(w =>
            w.id === data.workspaceId
              ? {
                  ...w,
                  projects: w.projects.map(p =>
                    p.id === data.projectId
                      ? {
                          ...p,
                          versions: p.versions.map(v =>
                            v.id === data.versionId
                              ? { ...v, components: [...v.components, data.component as Component] }
                              : v
                          )
                        }
                      : p
                  )
                }
              : w
          );
        }
        
        return {
          workspaces: newWorkspaces,
          auditHistory: state.auditHistory.filter(e => e.id !== entryId)
        };
      }),
      
      searchComponents: (query) => {
        const state = get();
        const results: SearchResult[] = [];
        const lowerQuery = query.toLowerCase();
        
        for (const workspace of state.workspaces) {
          for (const project of workspace.projects) {
            for (const version of project.versions) {
              for (const component of version.components) {
                if (
                  component.description?.toLowerCase().includes(lowerQuery) ||
                  component.designator?.toLowerCase().includes(lowerQuery) ||
                  component.mfgPn?.toLowerCase().includes(lowerQuery) ||
                  project.name.toLowerCase().includes(lowerQuery) ||
                  version.name.toLowerCase().includes(lowerQuery)
                ) {
                  results.push({ component, version, project, workspace });
                }
              }
            }
          }
        }
        
        return results;
      },
      
      getSelectedWorkspace: () => {
        const state = get();
        return state.workspaces.find(w => w.id === state.selectedWorkspaceId);
      },
      
      getSelectedProject: () => {
        const state = get();
        const workspace = state.workspaces.find(w => w.id === state.selectedWorkspaceId);
        return workspace?.projects.find(p => p.id === state.selectedProjectId);
      },
      
      getSelectedVersion: () => {
        const state = get();
        const workspace = state.workspaces.find(w => w.id === state.selectedWorkspaceId);
        const project = workspace?.projects.find(p => p.id === state.selectedProjectId);
        return project?.versions.find(v => v.id === state.selectedVersionId);
      }
    }),
    {
      name: 'inventory-storage'
    }
  )
);

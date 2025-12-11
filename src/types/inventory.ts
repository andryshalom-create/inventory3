export interface Component {
  id: string;
  description: string;
  designator: string;
  mfgPn: string;
  labStock: number;
  manufacturer?: string;
  supplier?: string;
  supplierPn?: string;
  rowIndex?: number; // For Google Sheets sync
}

export interface Version {
  id: string;
  name: string;
  components: Component[];
  createdAt: Date;
}

export interface Project {
  id: string;
  name: string;
  versions: Version[];
  createdAt: Date;
}

export interface Workspace {
  id: string;
  name: string;
  projects: Project[];
  createdAt: Date;
}

export interface InventoryData {
  workspaces: Workspace[];
}

export interface AuditEntry {
  id: string;
  type: 'component' | 'version' | 'project' | 'workspace';
  action: 'create' | 'update' | 'delete' | 'restore';
  itemName: string;
  data: unknown;
  userId: string;
  userName: string;
  timestamp: Date;
  reason?: string;
}

export interface SearchResult {
  component: Component;
  version: Version;
  project: Project;
  workspace: Workspace;
}

export type UserRole = 'superuser' | 'editor' | 'viewer';

export interface User {
  id: string;
  username: string;
  role: UserRole;
  email?: string;
  createdAt: Date;
}

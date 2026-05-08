// Workspace-related types
export interface Workspace {
  workspaceId: string;
  userId: string;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  isActive?: boolean;
  settings?: Record<string, any>;
}

export interface CreateWorkspaceInput {
  workspaceId: string;
  userId: string;
  name: string;
  description?: string;
}

export interface UpdateWorkspaceInput {
  workspaceId: string;
  name?: string;
  description?: string;
  settings?: Record<string, any>;
}

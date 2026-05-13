// Project-related types
export interface Project {
  id: string;
  workspaceId: string;
  slug: string;
  name: string;
  description?: string;
  status: "active" | "archived" | "deleted";
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, any>;
}

export interface CreateProjectInput {
  id: string;
  workspaceId: string;
  slug: string;
  name: string;
  description?: string;
}

export interface UpdateProjectInput {
  id: string;
  name?: string;
  description?: string;
  status?: "active" | "archived" | "deleted";
}

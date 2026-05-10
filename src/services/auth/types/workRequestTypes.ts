// Work Request-related types
export interface WorkRequest {
  requestId: string;
  workspaceId: string;
  userId?: string;
  title: string;
  description?: string;
  status: "pending" | "in-progress" | "completed" | "cancelled";
  priority?: "low" | "medium" | "high";
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
  metadata?: Record<string, any>;
}

export interface CreateWorkRequestInput {
  requestId: string;
  workspaceId: string;
  title: string;
  description?: string;
  priority?: "low" | "medium" | "high";
}

export interface UpdateWorkRequestInput {
  requestId: string;
  status?: "pending" | "in-progress" | "completed" | "cancelled";
  title?: string;
  description?: string;
  priority?: "low" | "medium" | "high";
}

// Early Access-related types
export interface EarlyAccess {
  accessId: string;
  email: string;
  status: "pending" | "approved" | "rejected";
  createdAt: number;
  approvedAt?: number;
  metadata?: Record<string, any>;
}

export interface CreateEarlyAccessInput {
  accessId: string;
  email: string;
}

export interface UpdateEarlyAccessInput {
  accessId: string;
  status?: "pending" | "approved" | "rejected";
}

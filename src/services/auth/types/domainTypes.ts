// Domain-related types
export interface Domain {
  domainId: string;
  workspaceId: string;
  domain: string;
  zoneId: string;
  status: "active" | "inactive" | "pending";
  verificationStatus: "verified" | "pending" | "failed";
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, any>;
}

export interface CreateDomainInput {
  domainId: string;
  workspaceId: string;
  domain: string;
  zoneId: string;
}

export interface UpdateDomainInput {
  domainId: string;
  status?: "active" | "inactive" | "pending";
  verificationStatus?: "verified" | "pending" | "failed";
}

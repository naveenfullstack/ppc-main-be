// Asset-related types
export interface Asset {
  assetId: string;
  workspaceId?: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  s3Url: string;
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, any>;
}

export interface CreateAssetInput {
  assetId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  s3Url: string;
  workspaceId?: string;
  metadata?: Record<string, any>;
}

export interface UpdateAssetInput {
  assetId: string;
  metadata?: Record<string, any>;
}

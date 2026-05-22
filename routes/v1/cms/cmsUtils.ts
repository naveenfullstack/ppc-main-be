export interface CollectionRow {
  collection_id: string;
  name: string;
  description?: string;
  workspace_id: string;
  tags?: string[];
  schema?: any;
  records?: any;
  send_email?: boolean;
  receive_email?: string;
  created_at?: Date;
  updated_at?: Date;
}

export const mapCollectionRow = (row: CollectionRow) => ({
  collectionId: row.collection_id,
  name: row.name,
  description: row.description ?? '',
  workspaceId: row.workspace_id,
  tags: row.tags || [],
  schema: row.schema || {},
  records: row.records || [],
  sendEmail: row.send_email ?? false,
  receiveEmail: row.receive_email ?? null,
  createdAt: row.created_at?.toISOString(),
  updatedAt: row.updated_at?.toISOString(),
});

export const mapCollectionSummary = (row: CollectionRow) => ({
  collectionId: row.collection_id,
  name: row.name,
  description: row.description ?? '',
  tags: row.tags || [],
  dataCount: Array.isArray(row.records) ? row.records.length : 0,
  sendEmail: row.send_email ?? false,
  receiveEmail: row.receive_email ?? null,
  createdAt: row.created_at?.toISOString(),
  updatedAt: row.updated_at?.toISOString(),
});

export const mapApiKeyRow = (row: any) => ({
  name: row.key_name,
  workspaceId: row.workspace_id,
  keyId: row.key_id,
  expire: !!row.expire_date,
  createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  active: row.is_active ?? false,
  expireDate: row.expire_date ? new Date(row.expire_date).toISOString() : null,
});

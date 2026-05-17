/**
 * Database column name mappings between camelCase (API) and snake_case (DB)
 */

export const userColumnMap = {
  // API Response → Database Column
  userId: 'user_id',
  firstName: 'first_name',
  lastName: 'last_name',
  email: 'email',
  password: 'password',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  lastLogin: 'last_login',
  isBlocked: 'is_blocked',
  workspaces: 'workspaces',
  country: 'country',
  city: 'city',
  zipCode: 'zip_code',
  address: 'address',
  contactNumber: 'contact_number',
  s3Url: 's3_url',
  assetUrl: 'asset_url',
  oldPasswords: 'old_passwords',
  twoStepEnabled: 'two_step_enabled',
  otp: 'otp',
  otpExpiresAt: 'otp_expires_at',
  otpVerifiedAt: 'otp_verified_at',
  isGoogleAuth: 'is_google_auth',
  profileImage: 'profile_image',
};

export const workspaceColumnMap = {
  workspaceId: 'workspace_id',
  subscriptionId: 'subscription_id',
  s3Url: 's3_url',
  companyName: 'company_name',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  superAdmins: 'super_admins',
};

export const billingColumnMap = {
  billingId: 'billing_id',
  workspaceId: 'workspace_id',
  accountCredits: 'account_credits',
  availableCredits: 'available_credits',
  monthToDateCost: 'month_to_date_cost',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  lastCreditAdmin: 'last_credit_admin',
  lastCreditUpdate: 'last_credit_update',
};

export const folderColumnMap = {
  folderId: 'folder_id',
  folderName: 'folder_name',
  workspaceId: 'workspace_id',
  parentFolderId: 'parent_folder_id',
  sharedUrls: 'shared_urls',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

export const assetColumnMap = {
  assetId: 'asset_id',
  fileId: 'file_id',
  fileName: 'file_name',
  fileType: 'file_type',
  size: 'size',
  folderId: 'folder_id',
  workspaceId: 'workspace_id',
  s3Key: 's3_key',
  s3Url: 's3_url',
  preview: 'preview',
  private: 'private',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

/**
 * Convert object keys from snake_case (DB) to camelCase (API)
 */
export function dbRowToCamelCase(dbRow: any, columnMap: Record<string, string>): any {
  if (!dbRow) return null;

  const result: any = {};
  const reverseMap = Object.fromEntries(
    Object.entries(columnMap).map(([camel, snake]) => [snake, camel])
  );

  for (const [dbColumn, value] of Object.entries(dbRow)) {
    const camelKey = reverseMap[dbColumn] || dbColumn;
    result[camelKey] = value;
  }

  return result;
}

/**
 * Convert object keys from camelCase (API) to snake_case (DB)
 */
export function camelCaseToDbColumns(obj: any, columnMap: Record<string, string>): any {
  if (!obj) return null;

  const result: any = {};

  for (const [camelKey, value] of Object.entries(obj)) {
    const dbColumn = columnMap[camelKey as keyof typeof columnMap] || camelKey;
    result[dbColumn] = value;
  }

  return result;
}

/**
 * Get snake_case column names for SELECT queries
 */
export function getDbColumnNames(columnMap: Record<string, string>): string[] {
  return Object.values(columnMap);
}

/**
 * Convert array of DB rows to camelCase
 */
export function dbRowsToCamelCase(
  dbRows: any[],
  columnMap: Record<string, string>
): any[] {
  return dbRows.map((row) => dbRowToCamelCase(row, columnMap));
}

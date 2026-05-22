import { pool } from '../../../../../shared/databases/client';
import { tables } from '../../../../../shared/databases/tables';
import { v4 as uuidv4 } from 'uuid';

export interface CollectionRecordSchema {
  [fieldName: string]: any;
}

export const getCollectionById = async (collectionId: string, workspaceId?: string) => {
  const query = `SELECT collection_id, workspace_id, schema, records FROM ${tables.COLLECTIONS} WHERE collection_id = $1${workspaceId ? ' AND workspace_id = $2' : ''}`;
  const values = workspaceId ? [collectionId, workspaceId] : [collectionId];
  const result = await pool.query(query, values);
  return result.rows[0];
};

export const addIdsToRecord = (data: any, schema: CollectionRecordSchema): any => {
  if (data === null || data === undefined) return data;

  if (Array.isArray(data)) {
    return data.map((item) => addIdsToRecord(item, schema));
  }

  if (typeof data === 'object') {
    const result: any = { ...data };
    if (!result.id) result.id = uuidv4();

    for (const key of Object.keys(result)) {
      if (key === 'id') continue;
      const fieldSchema = schema ? schema[key] : undefined;
      if (fieldSchema) {
        if (fieldSchema.isArray && Array.isArray(result[key]) && fieldSchema.fields) {
          result[key] = addIdsToRecord(result[key], fieldSchema.fields);
        } else if (fieldSchema.fields && typeof result[key] === 'object' && !Array.isArray(result[key])) {
          result[key] = addIdsToRecord(result[key], fieldSchema.fields);
        }
      }
    }

    return result;
  }

  return data;
};

const isPlainObject = (value: any): value is Record<string, any> => {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
};

const normalizeType = (type: string): string => type.toLowerCase();

const validateType = (value: any, fieldConfig: any, fieldPath: string): string | null => {
  if (fieldConfig.isArray) {
    if (!Array.isArray(value)) {
      return `Field '${fieldPath}' must be an array`;
    }
    return null;
  }

  if (fieldConfig.fields) {
    if (!isPlainObject(value)) {
      return `Field '${fieldPath}' must be an object`;
    }
    return null;
  }

  if (!fieldConfig.type) return null;

  const type = normalizeType(fieldConfig.type);
  if (value === null || value === undefined) return null;

  switch (type) {
    case 'text':
    case 'string':
      if (typeof value !== 'string') return `Field '${fieldPath}' must be a string`;
      break;
    case 'number':
    case 'numeric':
    case 'integer':
      if (typeof value !== 'number' || Number.isNaN(value)) return `Field '${fieldPath}' must be a number`;
      break;
    case 'boolean':
      if (typeof value !== 'boolean') return `Field '${fieldPath}' must be a boolean`;
      break;
    case 'json':
    case 'object':
      if (!isPlainObject(value)) return `Field '${fieldPath}' must be an object`;
      break;
    case 'array':
      if (!Array.isArray(value)) return `Field '${fieldPath}' must be an array`;
      break;
    case 'timestamp':
    case 'datetime':
    case 'date':
      if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
        return `Field '${fieldPath}' must be a valid date string`;
      }
      break;
    default:
      break;
  }

  return null;
};

const validateRecordAgainstSchema = (
  record: any,
  schema: CollectionRecordSchema,
  existingRecords: any[],
  path = 'record',
): string | null => {
  if (!isPlainObject(record)) {
    return `${path} must be an object`;
  }

  const allowedKeys = new Set(Object.keys(schema));
  for (const key of Object.keys(record)) {
    if (key === 'id') continue;
    if (!allowedKeys.has(key)) {
      return `Field '${path}.${key}' is not defined in collection schema`;
    }
  }

  for (const [fieldName, fieldConfig] of Object.entries(schema || {})) {
    const config: any = fieldConfig;
    const fieldPath = `${path}.${fieldName}`;
    const value = record[fieldName];

    if (config.required === true) {
      if (value === undefined || value === null || value === '') {
        const recordId = record.id;
        const existingRecord = existingRecords.find((existing: any) => existing?.id === recordId);
        if (!existingRecord || existingRecord[fieldName] === undefined || existingRecord[fieldName] === null || existingRecord[fieldName] === '') {
          return `Field '${fieldPath}' is required`;
        }
      }
    }

    if (value !== undefined && value !== null) {
      if (config.isArray) {
        if (!Array.isArray(value)) {
          return `Field '${fieldPath}' must be an array`;
        }
        if (config.fields) {
          for (let i = 0; i < value.length; i++) {
            const nestedError = validateRecordAgainstSchema(value[i], config.fields, existingRecords, `${fieldPath}[${i}]`);
            if (nestedError) return nestedError;
          }
        }
      } else if (config.fields) {
        const nestedError = validateRecordAgainstSchema(value, config.fields, existingRecords, fieldPath);
        if (nestedError) return nestedError;
      } else {
        const typeError = validateType(value, config, fieldPath);
        if (typeError) return typeError;
      }
    }
  }

  return null;
};

export const validateRecords = (
  records: any[],
  schema: CollectionRecordSchema,
  existingRecords: any[],
): string | null => {
  const existingRecordIds = new Set(
    existingRecords
      .map((r: any) => r?.id)
      .filter((id: any) => id !== undefined),
  );

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      return `Record at position ${i} must be an object`;
    }

    const error = validateRecordAgainstSchema(record, schema, existingRecords, `record[${i}]`);
    if (error) {
      return error;
    }
  }

  const uniqueFields = Object.entries(schema || {})
    .filter(([, config]) => (config as any).isUnique === true)
    .map(([name]) => name);

  if (uniqueFields.length > 0) {
    const existingValues = new Map<string, string>();
    for (const rec of existingRecords) {
      if (!rec || rec.id === undefined) continue;
      for (const fieldName of uniqueFields) {
        const value = rec[fieldName];
        if (value !== undefined && value !== null) {
          const key = typeof value === 'object' ? JSON.stringify(value) : String(value);
          existingValues.set(`${fieldName}:${key}`, rec.id);
        }
      }
    }

    const newValues = new Map<string, number>();
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      for (const fieldName of uniqueFields) {
        const value = rec[fieldName];
        if (value === undefined || value === null) continue;
        const key = typeof value === 'object' ? JSON.stringify(value) : String(value);
        const fingerprint = `${fieldName}:${key}`;
        const existingRecordId = existingValues.get(fingerprint);
        if (existingRecordId && !(rec.id && existingRecordIds.has(rec.id) && rec.id === existingRecordId)) {
          return `Record with this ${fieldName} already exists`;
        }
        if (newValues.has(fingerprint)) {
          return `Record with this ${fieldName} already exists`;
        }
        newValues.set(fingerprint, i);
      }
    }
  }

  return null;
};

export const updateRecordInArray = (records: any[], recordId: string, updatedFields: any): any[] => {
  return records.map((record) => {
    if (record.id !== recordId) return record;
    return { ...record, ...updatedFields, id: recordId };
  });
};

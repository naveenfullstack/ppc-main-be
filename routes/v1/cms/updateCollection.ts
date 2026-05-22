import { Request, Response } from "express";
import { pool } from "../../../shared/databases/client";
import { tables } from "../../../shared/databases/tables";
import { mapCollectionRow } from "./cmsUtils";
import { v4 as uuidv4 } from "uuid";

type SchemaField = any;

const validateSchemaValidationIds = async (
  schema: any,
): Promise<string | null> => {
  if (!schema || typeof schema !== "object") return null;

  for (const [fieldName, fieldConfig] of Object.entries(schema)) {
    const field: any = fieldConfig as any;

    if (field.validationId) {
      const q = `SELECT 1 FROM ${tables.COLLECTIONS} WHERE collection_id = $1`;
      const r = await pool.query(q, [field.validationId]);
      if (r.rows.length === 0) {
        return `Field '${fieldName}' references non-existent collection: ${field.validationId}`;
      }
    }

    if (field.fields) {
      const nestedError = await validateSchemaValidationIds(field.fields);
      if (nestedError) return nestedError;
    }
  }

  return null;
};

const addIdsToRecord = (
  data: any,
  schema: Record<string, SchemaField>,
): any => {
  if (data === null || data === undefined) return data;

  if (Array.isArray(data)) {
    return data.map((item) => addIdsToRecord(item, schema));
  }

  if (typeof data === "object") {
    const result: any = { ...data };
    if (!result.id) result.id = uuidv4();

    for (const key of Object.keys(result)) {
      if (key === "id") continue;
      const fieldSchema = schema ? schema[key] : undefined;
      if (fieldSchema) {
        if (
          fieldSchema.isArray &&
          Array.isArray(result[key]) &&
          fieldSchema.fields
        ) {
          result[key] = addIdsToRecord(result[key], fieldSchema.fields);
        } else if (
          fieldSchema.fields &&
          typeof result[key] === "object" &&
          !Array.isArray(result[key])
        ) {
          result[key] = addIdsToRecord(result[key], fieldSchema.fields);
        }
      }
    }

    return result;
  }

  return data;
};

export const updateCollection = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { collectionId } = req.params;
  const workspaceId = req.query.workspaceId as string;

  const {
    name,
    description,
    tags,
    // schema update helpers (from frontend)
    newSchemaFields,
    existingFieldUpdates,
    schema,
    records,
    sendEmail,
    receiveEmail,
  } = req.body;

  if (!collectionId) {
    res.status(400).json({ error: "collectionId is required" });
    return;
  }

  if (!workspaceId) {
    res.status(400).json({ error: "workspaceId query parameter is required" });
    return;
  }

  if (
    sendEmail === true &&
    (!receiveEmail ||
      typeof receiveEmail !== "string" ||
      receiveEmail.trim() === "")
  ) {
    res
      .status(400)
      .json({ error: "receiveEmail is required when sendEmail is true" });
    return;
  }

  if (tags !== undefined && !Array.isArray(tags)) {
    res.status(400).json({ error: "tags must be an array" });
    return;
  }

  if (records !== undefined && !Array.isArray(records)) {
    res.status(400).json({ error: "records must be an array" });
    return;
  }

  if (
    schema !== undefined &&
    (typeof schema !== "object" || Array.isArray(schema))
  ) {
    res.status(400).json({ error: "schema must be an object" });
    return;
  }

  try {
    const fetch = await pool.query(
      `SELECT collection_id, name, description, workspace_id, tags, schema, records, send_email, receive_email, created_at, updated_at
       FROM ${tables.COLLECTIONS} WHERE collection_id = $1`,
      [collectionId],
    );

    if (fetch.rows.length === 0) {
      res.status(404).json({ error: "Collection not found" });
      return;
    }

    const existing = fetch.rows[0];

    if (existing.workspace_id !== workspaceId) {
      res
        .status(403)
        .json({ error: "Collection does not belong to this workspace" });
      return;
    }

    // Prepare schema merging
    const existingSchema = existing.schema || {};
    let updatedSchema = { ...existingSchema };
    let schemaChanged = false;

    if (
      newSchemaFields &&
      typeof newSchemaFields === "object" &&
      Object.keys(newSchemaFields).length > 0
    ) {
      for (const [fieldName, fieldConfig] of Object.entries(newSchemaFields)) {
        if (existingSchema[fieldName]) {
          res
            .status(400)
            .json({ error: `Field '${fieldName}' already exists in schema` });
          return;
        }
        updatedSchema[fieldName] = fieldConfig as SchemaField;
      }
      schemaChanged = true;
    }

    if (
      existingFieldUpdates &&
      typeof existingFieldUpdates === "object" &&
      Object.keys(existingFieldUpdates).length > 0
    ) {
      for (const [fieldName, updates] of Object.entries(existingFieldUpdates)) {
        const updateConfig: any = updates as any;

        if (!existingSchema[fieldName]) {
          res
            .status(400)
            .json({ error: `Field '${fieldName}' does not exist in schema` });
          return;
        }

        const existingField = existingSchema[fieldName] as any;
        const updatedField: any = { ...existingField };

        if (updateConfig.required !== undefined)
          updatedField.required = updateConfig.required;
        if (updateConfig.isUnique !== undefined)
          updatedField.isUnique = updateConfig.isUnique;

        if ("validationId" in updateConfig) {
          if (
            updateConfig.validationId === null ||
            updateConfig.validationId === ""
          ) {
            delete updatedField.validationId;
          } else {
            updatedField.validationId = updateConfig.validationId;
          }
        }

        if (updateConfig.fields && typeof updateConfig.fields === "object") {
          updatedField.fields = updateConfig.fields;
          if (updateConfig.type) updatedField.type = updateConfig.type;
          if (updateConfig.isArray !== undefined)
            updatedField.isArray = updateConfig.isArray;
        }

        updatedSchema[fieldName] = updatedField;
      }
      schemaChanged = true;
    }

    // If a full schema object was provided, replace it (but still validate refs)
    if (schema !== undefined) {
      updatedSchema = schema;
      schemaChanged = true;
    }

    if (schemaChanged) {
      const validationError = await validateSchemaValidationIds(updatedSchema);
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }
    }

    // Handle records: add ids and perform simple validations similar to Dynamo implementation
    let recordsToSave = existing.records || [];
    if (records && Array.isArray(records)) {
      const currentSchema = schemaChanged
        ? updatedSchema
        : existing.schema || {};
      const existingRecords = existing.records || [];

      // Validate required fields for new records
      const existingRecordIds = new Set(
        existingRecords
          .map((r: any) => r.id)
          .filter((id: any) => id !== undefined),
      );

      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        if (record.id && existingRecordIds.has(record.id)) continue;
        for (const [fieldName, fieldConfig] of Object.entries(currentSchema)) {
          if ((fieldConfig as any).required === true) {
            const value = (record as any)[fieldName];
            if (value === undefined || value === null || value === "") {
              res
                .status(400)
                .json({
                  error: `Field '${fieldName}' is required but missing in record at position ${i}`,
                });
              return;
            }
          }
        }
      }

      // Basic unique constraint checks
      const uniqueFields = Object.entries(currentSchema)
        .filter(([_, config]) => (config as any).isUnique === true)
        .map(([name]) => name);

      if (uniqueFields.length > 0) {
        for (const fieldName of uniqueFields) {
          const existingValues = new Map<string, string>();
          for (const rec of existingRecords) {
            if (
              rec &&
              rec[fieldName] !== undefined &&
              rec[fieldName] !== null
            ) {
              const v =
                typeof rec[fieldName] === "object"
                  ? JSON.stringify(rec[fieldName])
                  : String(rec[fieldName]);
              existingValues.set(v, rec.id);
            }
          }

          const newValues = new Map<string, number>();
          for (let i = 0; i < records.length; i++) {
            const rec = records[i];
            const val = rec[fieldName];
            if (val === undefined || val === null) continue;
            const sval =
              typeof val === "object" ? JSON.stringify(val) : String(val);
            if (
              existingValues.has(sval) &&
              !(rec.id && existingRecordIds.has(rec.id))
            ) {
              res
                .status(400)
                .json({
                  error: `Record with this ${fieldName} already exists`,
                });
              return;
            }
            if (newValues.has(sval)) {
              res
                .status(400)
                .json({
                  error: `Record with this ${fieldName} already exists`,
                });
              return;
            }
            newValues.set(sval, i);
          }
        }
      }

      // Add ids
      recordsToSave = records.map((r: any) => addIdsToRecord(r, currentSchema));
    }

    // Build update query dynamically
    const setClauses: string[] = [];
    const values: any[] = [];

    if (name !== undefined) {
      setClauses.push(`name = $${values.length + 1}`);
      values.push(name);
    }
    if (description !== undefined) {
      setClauses.push(`description = $${values.length + 1}`);
      values.push(description);
    }
    if (tags !== undefined) {
      setClauses.push(`tags = $${values.length + 1}`);
      values.push(tags);
    }
    if (schemaChanged) {
      setClauses.push(`schema = $${values.length + 1}::jsonb`);
      values.push(JSON.stringify(updatedSchema));
    }
    if (records !== undefined) {
      setClauses.push(`records = $${values.length + 1}::jsonb`);
      values.push(JSON.stringify(recordsToSave));
    }
    if (sendEmail !== undefined) {
      setClauses.push(`send_email = $${values.length + 1}`);
      values.push(sendEmail);
    }
    if (receiveEmail !== undefined) {
      setClauses.push(`receive_email = $${values.length + 1}`);
      values.push(receiveEmail);
    }

    if (setClauses.length === 0) {
      res
        .status(400)
        .json({ error: "At least one field is required to update" });
      return;
    }

    const query = `UPDATE ${tables.COLLECTIONS} SET ${setClauses.join(", ")}, updated_at = NOW() WHERE collection_id = $${values.length + 1}
                   RETURNING collection_id, name, description, workspace_id, tags, schema, records, send_email, receive_email, created_at, updated_at`;
    values.push(collectionId);

    const updateRes = await pool.query(query, values);

    if (updateRes.rows.length === 0) {
      res.status(404).json({ error: "Collection not found" });
      return;
    }

    res.status(200).json({ collection: mapCollectionRow(updateRes.rows[0]) });
  } catch (error) {
    console.error("Error updating collection:", error);
    res.status(500).json({ error: "Could not update collection" });
  }
};

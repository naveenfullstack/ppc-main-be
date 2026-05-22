import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';
import { mapCollectionRow } from './cmsUtils';

export const createCollection = async (req: Request, res: Response): Promise<void> => {
  const { name, description, workspaceId, tags, schema, records, sendEmail, receiveEmail } = req.body;

  if (!name || typeof name !== 'string') {
    res.status(400).json({ error: 'Collection name is required' });
    return;
  }

  if (!workspaceId || typeof workspaceId !== 'string') {
    res.status(400).json({ error: 'workspaceId is required' });
    return;
  }

  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    res.status(400).json({ error: 'schema is required and must be an object' });
    return;
  }

  if (sendEmail === true && (!receiveEmail || typeof receiveEmail !== 'string' || receiveEmail.trim() === '')) {
    res.status(400).json({ error: 'receiveEmail is required when sendEmail is true' });
    return;
  }

  if (tags !== undefined && !Array.isArray(tags)) {
    res.status(400).json({ error: 'tags must be an array' });
    return;
  }

  if (records !== undefined && !Array.isArray(records)) {
    res.status(400).json({ error: 'records must be an array' });
    return;
  }

  const collectionId = uuidv4();
  const createdAt = new Date();

  try {
    const result = await pool.query(
      `INSERT INTO ${tables.COLLECTIONS} (collection_id, name, description, workspace_id, tags, schema, records, send_email, receive_email, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10, $11)
         RETURNING collection_id, name, description, workspace_id, tags, schema, records, send_email, receive_email, created_at, updated_at`,
        [
          collectionId,
          name,
          description ?? null,
          workspaceId,
          tags || [],
          JSON.stringify(schema),
          records ? JSON.stringify(records) : null,
          sendEmail ?? false,
          receiveEmail ?? null,
          createdAt,
          createdAt,
        ]
    );

    res.status(201).json({ collection: mapCollectionRow(result.rows[0]) });
  } catch (error) {
    console.error('Error creating collection:', error);
    res.status(500).json({ error: 'Could not create collection' });
  }
};

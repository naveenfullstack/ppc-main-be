import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';
import { mapCollectionRow } from './cmsUtils';

export const getCollectionById = async (req: Request, res: Response): Promise<void> => {
  const { collectionId } = req.params;
  const workspaceId = req.query.workspaceId as string;

  if (!collectionId) {
    res.status(400).json({ error: 'collectionId is required' });
    return;
  }

  if (!workspaceId || typeof workspaceId !== 'string') {
    res.status(400).json({ error: 'workspaceId query parameter is required' });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT collection_id, name, description, workspace_id, tags, schema, records, send_email, receive_email, created_at, updated_at
       FROM ${tables.COLLECTIONS}
       WHERE collection_id = $1`,
      [collectionId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Collection not found' });
      return;
    }

    const collection = result.rows[0];

    if (collection.workspace_id !== workspaceId) {
      res.status(403).json({ error: 'Collection does not belong to this workspace' });
      return;
    }

    res.status(200).json({ collection: mapCollectionRow(collection) });
  } catch (error) {
    console.error('Error retrieving collection:', error);
    res.status(500).json({ error: 'Could not retrieve collection' });
  }
};

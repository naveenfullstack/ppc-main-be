import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';
import { mapCollectionSummary } from './cmsUtils';

export const getCollections = async (req: Request, res: Response): Promise<void> => {
  const workspaceId = req.query.workspaceId as string;

  if (!workspaceId || typeof workspaceId !== 'string') {
    res.status(400).json({ error: 'workspaceId query parameter is required' });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT collection_id, name, description, workspace_id, tags, schema, records, send_email, receive_email, created_at, updated_at
       FROM ${tables.COLLECTIONS}
       WHERE workspace_id = $1
       ORDER BY created_at DESC`,
      [workspaceId]
    );

    const collections = result.rows.map(mapCollectionSummary);

    res.status(200).json({
      collections,
      count: collections.length,
    });
  } catch (error) {
    console.error('Error retrieving collections:', error);
    res.status(500).json({ error: 'Could not retrieve collections' });
  }
};

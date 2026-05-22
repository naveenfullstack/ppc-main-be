import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';

export const deleteCollection = async (req: Request, res: Response): Promise<void> => {
  const { collectionId } = req.params;
  const workspaceId = req.query.workspaceId as string | undefined;

  if (!collectionId) {
    res.status(400).json({ error: 'collectionId is required' });
    return;
  }

  try {
    const values = [collectionId];
    let query = `DELETE FROM ${tables.COLLECTIONS} WHERE collection_id = $1`;

    if (workspaceId) {
      query += ' AND workspace_id = $2';
      values.push(workspaceId);
    }

    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Collection not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Collection deleted successfully' });
  } catch (error) {
    console.error('Error deleting collection:', error);
    res.status(500).json({ error: 'Could not delete collection' });
  }
};

import { Request, Response } from 'express';
import { pool } from '../../../../../shared/databases/client';
import { tables } from '../../../../../shared/databases/tables';
import { getCollectionById } from './recordUtils';

export const deleteRecord = async (req: Request, res: Response): Promise<void> => {
  try {
    const { collectionId, recordId } = req.params as { collectionId?: string; recordId?: string };

    if (!collectionId) {
      res.status(400).json({ error: 'collectionId is required' });
      return;
    }

    if (!recordId) {
      res.status(400).json({ error: 'recordId is required' });
      return;
    }

    const workspaceId = req.apiKey?.workspaceId;
    if (!workspaceId) {
      res.status(401).json({ error: 'Unauthorized: workspace context missing' });
      return;
    }

    const collection = await getCollectionById(collectionId, workspaceId);
    if (!collection) {
      res.status(404).json({ error: 'Collection not found or not accessible from this API key' });
      return;
    }

    const existingRecords = collection.records || [];
    const recordIndex = existingRecords.findIndex((record: any) => record.id === recordId);
    if (recordIndex === -1) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }

    const updatedRecords = [...existingRecords.slice(0, recordIndex), ...existingRecords.slice(recordIndex + 1)];

    await pool.query(
      `UPDATE ${tables.COLLECTIONS} SET records = $1::jsonb, updated_at = NOW() WHERE collection_id = $2`,
      [JSON.stringify(updatedRecords), collectionId],
    );

    res.status(200).json({
      message: 'Record deleted successfully',
      collectionId,
      workspaceId: collection.workspace_id,
      recordId,
    });
  } catch (error) {
    console.error('Error deleting record:', error);
    res.status(500).json({ error: 'Could not delete record' });
  }
};

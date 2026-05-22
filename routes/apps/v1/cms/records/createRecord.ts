import { Request, Response } from 'express';
import { pool } from '../../../../../shared/databases/client';
import { tables } from '../../../../../shared/databases/tables';
import {
  addIdsToRecord,
  getCollectionById,
  validateRecords,
} from './recordUtils';

export const createRecord = async (req: Request, res: Response): Promise<void> => {
  try {
    const { collectionId } = req.params as { collectionId?: string };
    const payload = req.body.record ?? req.body.records ?? req.body.data ?? req.body;

    if (!collectionId) {
      res.status(400).json({ error: 'collectionId is required' });
      return;
    }

    if (payload === undefined || payload === null) {
      res.status(400).json({ error: 'record or records payload is required' });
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
    const schema = collection.schema || {};

    const records = Array.isArray(payload) ? payload : [payload];
    const validationError = validateRecords(records, schema, existingRecords);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const recordsToSave = records.map((record) => addIdsToRecord(record, schema));
    const updatedRecords = [...existingRecords, ...recordsToSave];

    await pool.query(
      `UPDATE ${tables.COLLECTIONS} SET records = $1::jsonb, updated_at = NOW() WHERE collection_id = $2`,
      [JSON.stringify(updatedRecords), collectionId],
    );

    res.status(201).json({
      message: 'Records created successfully',
      collectionId,
      workspaceId,
      records: recordsToSave,
    });
  } catch (error) {
    console.error('Error creating record:', error);
    res.status(500).json({ error: 'Could not create record' });
  }
};

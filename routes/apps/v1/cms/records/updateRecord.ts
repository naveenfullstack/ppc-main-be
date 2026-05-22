import { Request, Response } from 'express';
import { pool } from '../../../../../shared/databases/client';
import { tables } from '../../../../../shared/databases/tables';
import {
  addIdsToRecord,
  getCollectionById,
  validateRecords,
  updateRecordInArray,
} from './recordUtils';

export const updateRecord = async (req: Request, res: Response): Promise<void> => {
  try {
    const { collectionId, recordId } = req.params as { collectionId?: string; recordId?: string };
    const payload = req.body.record ?? req.body.data ?? req.body;

    if (!collectionId) {
      res.status(400).json({ error: 'collectionId is required' });
      return;
    }

    if (!recordId) {
      res.status(400).json({ error: 'recordId is required' });
      return;
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      res.status(400).json({ error: 'record update payload must be an object' });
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
    const existingRecord = existingRecords.find((record: any) => record.id === recordId);
    if (!existingRecord) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }

    const updatedRecord = addIdsToRecord({ ...existingRecord, ...payload, id: recordId }, schema);
    const recordsToValidate = existingRecords.map((record: any) => (record.id === recordId ? updatedRecord : record));
    const validationError = validateRecords([updatedRecord], schema, existingRecords.filter((record: any) => record.id !== recordId));
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const updatedRecords = updateRecordInArray(existingRecords, recordId, updatedRecord);

    await pool.query(
      `UPDATE ${tables.COLLECTIONS} SET records = $1::jsonb, updated_at = NOW() WHERE collection_id = $2`,
      [JSON.stringify(updatedRecords), collectionId],
    );

    res.status(200).json({
      message: 'Record updated successfully',
      collectionId,
      workspaceId: collection.workspace_id,
      record: updatedRecord,
    });
  } catch (error) {
    console.error('Error updating record:', error);
    res.status(500).json({ error: 'Could not update record' });
  }
};

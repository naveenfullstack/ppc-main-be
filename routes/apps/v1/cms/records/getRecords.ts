import { Request, Response } from 'express';
import { getCollectionById } from './recordUtils';

export const getRecords = async (req: Request, res: Response): Promise<void> => {
  try {
    const { collectionId } = req.params as { collectionId?: string };

    if (!collectionId) {
      res.status(400).json({ error: 'collectionId is required' });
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

    res.status(200).json({
      message: 'Records retrieved successfully',
      collectionId,
      workspaceId,
      count: Array.isArray(collection.records) ? collection.records.length : 0,
      records: collection.records || [],
    });
  } catch (error) {
    console.error('Error fetching records:', error);
    res.status(500).json({ error: 'Could not fetch records' });
  }
};

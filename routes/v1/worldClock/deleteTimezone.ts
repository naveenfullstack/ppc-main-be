import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

export const deleteTimezone = async (req: Request, res: Response): Promise<void> => {
  const { widgetId } = req.params;

  if (!widgetId) {
    res.status(400).json({ error: 'widgetId is required' });
    return;
  }

  try {
    const result = await pool.query(
      `DELETE FROM world_clock
       WHERE widget_id = $1
       RETURNING widget_id`,
      [widgetId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Timezone not found' });
      return;
    }

    res.status(200).json({ message: 'Timezone deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not delete timezone' });
  }
};

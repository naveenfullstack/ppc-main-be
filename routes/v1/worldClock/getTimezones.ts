import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

export const getTimezones = async (req: Request, res: Response): Promise<void> => {
  const { workspaceId } = req.params;

  if (!workspaceId) {
    res.status(400).json({ error: 'workspaceId is required' });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT id, name, country, timezone, country_name as "countryName", workspace_id as "workspaceId", widget_id as "widgetId", created_at as "createdAt"
       FROM world_clock
       WHERE workspace_id = $1
       ORDER BY created_at DESC`,
      [workspaceId]
    );

    const timezones = result.rows.map(row => ({
      name: row.name,
      country: row.country,
      timezone: row.timezone,
      countryName: row.countryName,
      workspaceId: row.workspaceId,
      widgetId: row.widgetId,
      createdAt: row.createdAt?.toISOString(),
    }));

    res.status(200).json(timezones);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not retrieve timezones' });
  }
};

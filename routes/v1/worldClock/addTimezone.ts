import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { v4 as uuidv4 } from 'uuid';

export const addTimezone = async (req: Request, res: Response): Promise<void> => {
  const body = req.body;

  if (Array.isArray(body)) {
    // Bulk add
    const timezones = body;
    const newTimezones: any[] = [];

    // Validate all timezones have required fields
    for (const tz of timezones) {
      if (!tz.timezone || !tz.workspaceId) {
        res.status(400).json({ error: 'Each timezone object must have timezone and workspaceId' });
        return;
      }
    }

    try {
      for (const tz of timezones) {
        const { name, country, timezone, countryName, workspaceId } = tz;
        const widgetId = uuidv4();

        const result = await pool.query(
          `INSERT INTO world_clock (name, country, timezone, country_name, workspace_id, widget_id, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW())
           RETURNING id, name, country, timezone, country_name as "countryName", workspace_id as "workspaceId", widget_id as "widgetId", created_at as "createdAt"`,
          [name, country, timezone, countryName, workspaceId, widgetId]
        );

        newTimezones.push({
          name: result.rows[0].name,
          country: result.rows[0].country,
          timezone: result.rows[0].timezone,
          countryName: result.rows[0].countryName,
          workspaceId: result.rows[0].workspaceId,
          widgetId: result.rows[0].widgetId,
          createdAt: result.rows[0].createdAt?.toISOString(),
        });
      }

      res.status(201).json(newTimezones);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not add timezones in bulk' });
    }
  } else {
    // Single add
    const { name, country, timezone, countryName, workspaceId } = body;

    if (!timezone || !workspaceId) {
      res.status(400).json({ error: 'timezone and workspaceId are required' });
      return;
    }

    const widgetId = uuidv4();

    try {
      const result = await pool.query(
        `INSERT INTO world_clock (name, country, timezone, country_name, workspace_id, widget_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING id, name, country, timezone, country_name as "countryName", workspace_id as "workspaceId", widget_id as "widgetId", created_at as "createdAt"`,
        [name, country, timezone, countryName, workspaceId, widgetId]
      );

      res.status(201).json({
        name: result.rows[0].name,
        country: result.rows[0].country,
        timezone: result.rows[0].timezone,
        countryName: result.rows[0].countryName,
        workspaceId: result.rows[0].workspaceId,
        widgetId: result.rows[0].widgetId,
        createdAt: result.rows[0].createdAt?.toISOString(),
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not add timezone' });
    }
  }
};

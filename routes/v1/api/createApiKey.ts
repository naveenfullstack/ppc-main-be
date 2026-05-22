import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { pool } from "../../../shared/databases/client";
import { tables } from "../../../shared/databases/tables";
import { mapApiKeyRow } from "./apiUtils";

export const createApiKey = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      res.status(500).json({ error: "JWT_SECRET is not configured" });
      return;
    }

    const { workspaceId, keyName, expireDate, expire } = req.body;

    if (!workspaceId || typeof workspaceId !== "string") {
      res
        .status(400)
        .json({ error: "workspaceId is required and must be a string" });
      return;
    }

    if (!keyName || typeof keyName !== "string") {
      res
        .status(400)
        .json({ error: "keyName is required and must be a string" });
      return;
    }

    if (expire !== undefined && typeof expire !== "boolean") {
      res.status(400).json({ error: "expire must be a boolean" });
      return;
    }

    let expiry: Date | null = null;
    if (expire === false) {
      expiry = null;
    } else if (
      expire === true ||
      (expireDate !== undefined && expireDate !== null)
    ) {
      if (!expireDate) {
        res
          .status(400)
          .json({ error: "expireDate is required when expire is true" });
        return;
      }

      expiry = new Date(expireDate);
      if (Number.isNaN(expiry.getTime())) {
        res
          .status(400)
          .json({ error: "expireDate must be a valid ISO date string" });
        return;
      }
      if (expiry.getTime() <= Date.now()) {
        res.status(400).json({ error: "expireDate must be in the future" });
        return;
      }
    }

    const createdAt = new Date();
    const payload: any = {
      workspaceId,
      createdAt: createdAt.toISOString(),
      keyName,
    };

    let token: string;
    if (expiry) {
      const ttlSeconds = Math.max(
        1,
        Math.floor((expiry.getTime() - createdAt.getTime()) / 1000),
      );
      payload.expireDate = expiry.toISOString();
      token = jwt.sign(payload, jwtSecret, { expiresIn: `${ttlSeconds}s` });
    } else {
      token = jwt.sign(payload, jwtSecret);
    }

    const keyId = uuidv4();
    const result = await pool.query(
      `INSERT INTO ${tables.API_KEYS} (key_id, workspace_id, key_name, hashed_key, expire_date, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING key_id, workspace_id, key_name, expire_date, is_active, created_at, updated_at`,
      [
        keyId,
        workspaceId,
        keyName,
        token,
        expiry ? expiry.toISOString() : null,
        true,
        createdAt,
        createdAt,
      ],
    );

    const apiKeyData = mapApiKeyRow(result.rows[0]);

    res.status(201).json({
      message: "API key created successfully",
      keyId,
      data: {
        ...apiKeyData,
        apiKey: token,
      },
    });
  } catch (error) {
    console.error("Error creating API key:", error);
    res.status(500).json({ error: "Could not create API key" });
  }
};

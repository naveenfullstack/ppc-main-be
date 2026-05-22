import { Request, Response } from "express";
import { generateS3GetSignedUrl } from "../../../shared/utils/s3SignedUrlUtils";

function parseS3Url(
  rawUrl?: string,
): { bucketName?: string; s3Key: string } | null {
  if (!rawUrl) {
    return null;
  }

  try {
    const url = new URL(rawUrl);
    const hostParts = url.hostname.split(".");
    const bucketName = hostParts[0];
    const pathParts = url.pathname.split("/").filter(Boolean);

    if (!hostParts.length || pathParts.length === 0) {
      return null;
    }

    return {
      bucketName,
      s3Key: pathParts.join("/"),
    };
  } catch {
    const pathParts = rawUrl.split("/").filter(Boolean);
    if (pathParts.length === 0) {
      return null;
    }

    return {
      s3Key: pathParts.join("/"),
    };
  }
}

export const getSignedUrl = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    let bucketName = (req.query.bucketName || req.body.bucketName) as
      | string
      | undefined;
    let s3Key = (req.query.s3Key || req.body.s3Key) as string | undefined;
    const s3Url = (req.query.s3Url || req.body.s3Url) as string | undefined;
    const expireTimeRaw = req.query.expireTime || req.body.expireTime;
    const forceDownloadRaw = req.query.forceDownload || req.body.forceDownload;
    const expireTime = parseInt(expireTimeRaw as string, 10);
    const forceDownload =
      forceDownloadRaw === "true" || forceDownloadRaw === true;

    if (!bucketName || !s3Key) {
      const parsed = parseS3Url(s3Url);
      if (parsed) {
        bucketName = bucketName || parsed.bucketName;
        s3Key = s3Key || parsed.s3Key;
      }
    }

    if (!bucketName) {
      res.status(400).json({ error: "bucketName is required" });
      return;
    }

    if (!s3Key) {
      res.status(400).json({ error: "s3Key is required" });
      return;
    }

    const signedUrl = await generateS3GetSignedUrl(bucketName, s3Key, {
      expireTime: expireTime,
      forceDownload,
    });

    res.status(200).json({
      bucketName,
      s3Key,
      expireTime: Number.isFinite(expireTime) ? expireTime : 900,
      forceDownload,
      signedUrl,
    });
  } catch (error: any) {
    console.error("Error generating signed URL:", error?.message || error);
    res.status(500).json({
      error: error?.message || "Failed to generate signed URL",
    });
  }
};

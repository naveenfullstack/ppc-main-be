import { Request, Response } from "express";
import { deleteFileFromInternalS3 } from "../../../shared/utils/s3InternalUtils";

export async function deleteInternalAsset(req: Request, res: Response) {
  const payload = req.body?.data ?? req.body;
  const { bucketName, s3Key } = payload;

  if (!bucketName || !s3Key) {
    return res
      .status(400)
      .json({ success: false, message: "bucketName and s3Key are required" });
  }

  const result = await deleteFileFromInternalS3(s3Key, bucketName);

  if (!result.success) {
    return res.status(500).json({ success: false, error: result.error });
  }

  return res.json({
    success: true,
    bucketName,
    s3Key,
    message: "Internal object deleted successfully",
  });
}

export default deleteInternalAsset;

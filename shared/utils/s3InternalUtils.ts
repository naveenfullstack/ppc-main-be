import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

export interface S3UploadResult {
  success: boolean;
  s3Url?: string;
  s3Key?: string;
  error?: string;
}

/**
 * Upload file to the internal S3 bucket defined by `S3_BUCKET_NAME_INTERNAL`.
 */
export async function uploadFileToInternalS3(
  fileBuffer: Buffer | Uint8Array,
  s3Key: string,
  contentType: string,
): Promise<S3UploadResult> {
  try {
    const bucketName =
      `${process.env.S3_BUCKET_NAME_INTERNAL}-${process.env.ENV}` || "";
    const region = process.env.AWS_REGION || "us-east-1";
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID || "";
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || "";

    const s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: false,
    });

    const uploadCommand = new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      Body: fileBuffer,
      ContentType: contentType,
    });

    const uploadResponse = await s3Client.send(uploadCommand);

    const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${s3Key}`;

    return {
      success: true,
      s3Url,
      s3Key,
    };
  } catch (error: any) {
    console.error("Internal S3 upload error:", error);
    return {
      success: false,
      error: error?.message || "Failed to upload to internal S3",
    };
  }
}

export async function deleteFileFromInternalS3(
  s3Key: string,
  bucketName?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const resolvedBucketName = bucketName || `${process.env.S3_BUCKET_NAME_INTERNAL}-${process.env.ENV}`;
    const region = process.env.AWS_REGION || "us-east-1";
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID || "";
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || "";

    const s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: false,
    });

    const deleteCommand = new DeleteObjectCommand({
      Bucket: resolvedBucketName,
      Key: s3Key,
    });

    await s3Client.send(deleteCommand);

    return { success: true };
  } catch (error: any) {
    console.error("Internal S3 delete error:", error);
    return {
      success: false,
      error: error?.message || "Failed to delete from internal S3",
    };
  }
}

export function getExtensionFromMimeTypeInternal(mimeType: string): string {
  const mimeToExt: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/svg+xml": "svg",
    "image/bmp": "bmp",
    "video/mp4": "mp4",
    "application/pdf": "pdf",
    "text/plain": "txt",
    "application/json": "json",
  };

  return mimeToExt[mimeType.toLowerCase()] || "bin";
}

export function generateS3KeyInternal(
  workspaceId: string,
  assetId: string,
  fileExtension: string,
  isPreview?: boolean,
): string {
  if (isPreview) return `${workspaceId}/previews/${assetId}.${fileExtension}`;
  return `${workspaceId}/${assetId}.${fileExtension}`;
}

export function generateAssetIdInternal(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
}

export function sanitizeFileNameInternal(fileName: string): string {
  return fileName.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9.-]/g, "");
}

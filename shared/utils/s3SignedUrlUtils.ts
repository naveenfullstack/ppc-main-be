import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const DEFAULT_REGION = process.env.AWS_REGION || "us-east-1";
const DEFAULT_EXPIRES_IN_SECONDS = 900; // 15 minutes

export interface GenerateSignedUrlOptions {
  expireTime?: number;
  forceDownload?: boolean;
}

function createS3Client() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || DEFAULT_REGION;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error(
      "AWS credentials are not configured in environment variables",
    );
  }

  return new S3Client({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    requestChecksumCalculation: "WHEN_REQUIRED", // ← add this
    responseChecksumValidation: "WHEN_REQUIRED", // ← add this
  });
}

export async function generateS3GetSignedUrl(
  bucketName: string,
  s3Key: string,
  options: GenerateSignedUrlOptions = {},
): Promise<string> {
  if (!bucketName || !bucketName.toString().trim()) {
    throw new Error("bucketName is required");
  }

  if (!s3Key || !s3Key.toString().trim()) {
    throw new Error("s3Key is required");
  }

  const expiresIn =
    options.expireTime && Number.isFinite(options.expireTime)
      ? options.expireTime
      : DEFAULT_EXPIRES_IN_SECONDS;

  const s3Client = createS3Client();
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: s3Key,
    ...(options.forceDownload
      ? { ResponseContentDisposition: "attachment" }
      : {}),
  });

  return getSignedUrl(s3Client, command, {
    expiresIn,
  });
}

import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

export interface S3UploadOptions {
    bucketName?: string;
    metadata?: Record<string, string>;
    isPrivate?: boolean; // If true, private access; if false, public read-only
    isReduced?: boolean; // If true, upload compressed version; if false/null, upload original to root
}

export interface S3UploadResult {
    success: boolean;
    s3Url?: string;
    s3Key?: string;
    error?: string;
}

/**
 * Upload file to S3
 * @param fileBuffer - File buffer to upload
 * @param s3Key - S3 object key/path
 * @param contentType - File MIME type
 * @param options - Upload options (bucketName, metadata, isPrivate)
 * @returns Upload result with s3Url and s3Key
 */
export async function uploadFileToS3(
    fileBuffer: Buffer | Uint8Array,
    s3Key: string,
    contentType: string,
    options?: S3UploadOptions
): Promise<S3UploadResult> {
    try {
        const isPrivate = options?.isPrivate ?? false; // Default to public read-only

        // Select bucket suffix based on privacy setting
        const bucketSuffix = isPrivate
            ? process.env.S3_BUCKET_NAME_CLIENT_PRIVATE
            : process.env.S3_BUCKET_NAME_CLIENT;

        const bucketName = `${process.env.S3_BUCKET_NAME}-${process.env.ENV}-${bucketSuffix}`;
        const region = process.env.AWS_REGION || 'us-east-1';
        const accessKeyId = process.env.AWS_ACCESS_KEY_ID || '';
        const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || '';

        console.log('S3 Upload Details:', {
            bucketName,
            region,
            s3Key,
            contentType,
            fileSize: fileBuffer.length,
            accessKeyId: accessKeyId ? accessKeyId.substring(0, 4) + '***' : 'MISSING',
            secretAccessKey: secretAccessKey ? '***' : 'MISSING',
            isPrivate,
        });

        // Create S3Client for each request (like frontend does)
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
            Metadata: options?.metadata,
            // ACLs are disabled on this bucket, use bucket policies for public access control
        });

        console.log('Sending upload command...', {
            bucket: bucketName,
            key: s3Key,
            contentType,
        });

        const uploadResponse = await s3Client.send(uploadCommand);

        console.log('S3 Upload Response:', {
            status: uploadResponse.$metadata?.httpStatusCode,
            requestId: uploadResponse.$metadata?.requestId,
        });

        // Generate S3 URL (without region in domain, matching AWS standard format)
        const s3Url = `https://${bucketName}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${s3Key}`;

        console.log('Generated S3 URL:', s3Url);

        return {
            success: true,
            s3Url,
            s3Key,
        };
    } catch (error: any) {
        console.error('Error uploading to S3:', {
            message: error.message,
            code: error.code,
            name: error.name,
            statusCode: error.$metadata?.httpStatusCode,
            requestId: error.$metadata?.requestId,
            stack: error.stack,
        });
        return {
            success: false,
            error: error.message || 'Failed to upload to S3',
        };
    }
}

export async function deleteFileFromS3(
    s3Key: string,
    isPrivate?: boolean,
): Promise<{ success: boolean; error?: string }> {
    try {
        const bucketSuffix = isPrivate
            ? process.env.S3_BUCKET_NAME_CLIENT_PRIVATE
            : process.env.S3_BUCKET_NAME_CLIENT;
        const bucketName = `${process.env.S3_BUCKET_NAME}-${process.env.ENV}-${bucketSuffix}`;
        const region = process.env.AWS_REGION || 'us-east-1';
        const accessKeyId = process.env.AWS_ACCESS_KEY_ID || '';
        const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || '';

        const s3Client = new S3Client({
            region,
            credentials: {
                accessKeyId,
                secretAccessKey,
            },
            forcePathStyle: false,
        });

        const deleteCommand = new DeleteObjectCommand({
            Bucket: bucketName,
            Key: s3Key,
        });

        await s3Client.send(deleteCommand);

        return { success: true };
    } catch (error: any) {
        console.error('Error deleting from S3:', {
            message: error.message,
            code: error.code,
            name: error.name,
            statusCode: error.$metadata?.httpStatusCode,
            requestId: error.$metadata?.requestId,
            stack: error.stack,
        });
        return {
            success: false,
            error: error.message || 'Failed to delete file from S3',
        };
    }
}

/**
 * Get file extension from MIME type
 * @param mimeType - File MIME type
 * @returns File extension without dot
 */
export function getExtensionFromMimeType(mimeType: string): string {
    const mimeToExt: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/gif': 'gif',
        'image/webp': 'webp',
        'image/svg+xml': 'svg',
        'image/bmp': 'bmp',
        'video/mp4': 'mp4',
        'video/mpeg': 'mpeg',
        'video/quicktime': 'mov',
        'video/x-msvideo': 'avi',
        'application/pdf': 'pdf',
        'application/msword': 'doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
        'application/vnd.ms-excel': 'xls',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
        'application/vnd.ms-powerpoint': 'ppt',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
        'application/zip': 'zip',
        'application/x-zip-compressed': 'zip',
        'application/x-rar-compressed': 'rar',
        'application/x-7z-compressed': '7z',
        'application/x-tar': 'tar',
        'application/gzip': 'gz',
        'text/plain': 'txt',
        'text/html': 'html',
        'text/css': 'css',
        'text/javascript': 'js',
        'application/javascript': 'js',
        'application/json': 'json',
        'application/xml': 'xml',
        'text/xml': 'xml',
    };

    return mimeToExt[mimeType.toLowerCase()] || 'bin';
}

/**
 * Generate S3 key from workspace and asset ID
 * @param workspaceId - Workspace ID
 * @param assetId - Asset ID
 * @param fileExtension - File extension
 * @param isPreview - If true, upload to preview folder; if false/null, upload to workspace root
 * @returns S3 key path
 */
export function generateS3Key(
    workspaceId: string,
    assetId: string,
    fileExtension: string,
    isPreview?: boolean
): string {
    if (isPreview) {
        return `${workspaceId}/previews/${assetId}.${fileExtension}`;
    }
    return `${workspaceId}/${assetId}.${fileExtension}`;
}

/**
 * Sanitize filename
 * @param fileName - Original filename
 * @returns Sanitized filename
 */
export function sanitizeFileName(fileName: string): string {
    return fileName.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, '');
}

/**
 * Generate asset ID (timestamp-based)
 * @returns Generated asset ID
 */
export function generateAssetId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
}

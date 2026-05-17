import sharp from 'sharp';

export interface ImageConversionResult {
    originalBuffer: Buffer;
    originalSize: number;
    compressedBuffer: Buffer;
    compressedSize: number;
    compressionRatio: number;
}

export interface PreviewData {
    s3Url: string;
    s3Key: string;
    size: number;
    fileType: string;
    assetId: string;
}

/**
 * Check if a file is an image based on MIME type
 * @param mimeType - File MIME type
 * @returns True if it's an image type
 */
export function isImageFile(mimeType: string): boolean {
    return mimeType.startsWith('image/');
}

/**
 * Convert image to AVIF format with compression
 * @param imageBuffer - Image buffer to convert
 * @param quality - AVIF quality (1-100, default: 50)
 * @param maxWidth - Maximum width in pixels (default: 1920)
 * @returns Conversion result with original and compressed buffers
 */
export async function convertToAVIF(
    imageBuffer: Buffer,
    quality: number = 50,
    maxWidth: number = 1920
): Promise<ImageConversionResult> {
    try {
        const originalSize = imageBuffer.length;

        console.log(`[Image Converter] Processing image, Original size: ${(originalSize / 1024 / 1024).toFixed(2)}MB`);

        // Get image metadata to check dimensions
        const metadata = await sharp(imageBuffer).metadata();
        const originalWidth = metadata.width || 0;
        const originalHeight = metadata.height || 0;

        console.log(`[Image Converter] Original dimensions: ${originalWidth}x${originalHeight}`);

        // Process image with sharp
        let sharpInstance = sharp(imageBuffer);

        // Resize if wider than maxWidth (maintain aspect ratio)
        if (originalWidth > maxWidth) {
            sharpInstance = sharpInstance.resize(maxWidth, null, {
                withoutEnlargement: true,
                fit: 'inside'
            });
            console.log(`[Image Converter] Resizing to max width: ${maxWidth}px`);
        }

        // Validate and clamp quality
        const clampedQuality = Math.min(100, Math.max(1, quality));

        // Convert to AVIF
        const compressedBuffer = await sharpInstance
            .avif({
                quality: clampedQuality,
                effort: 2, // Balance between speed and compression
                chromaSubsampling: '4:2:0', // Use chroma subsampling for faster encoding
            })
            .toBuffer();

        const compressedSize = compressedBuffer.length;
        const compressionRatio = ((1 - compressedSize / originalSize) * 100);

        console.log(`[Image Converter] Compressed size: ${(compressedSize / 1024 / 1024).toFixed(2)}MB (${compressionRatio.toFixed(1)}% reduction)`);

        return {
            originalBuffer: imageBuffer,
            originalSize,
            compressedBuffer,
            compressedSize,
            compressionRatio,
        };
    } catch (error: any) {
        console.error('[Image Converter] Error converting image:', error);
        throw new Error(`Failed to convert image: ${error.message}`);
    }
}

/**
 * Generate preview data object for database storage
 * @param s3Url - S3 URL of the preview file
 * @param s3Key - S3 key of the preview file
 * @param size - File size in bytes
 * @param assetId - Asset ID (used to generate preview asset ID)
 * @returns Preview data object
 */
export function generatePreviewData(
    s3Url: string,
    s3Key: string,
    size: number,
    assetId: string
): PreviewData {
    return {
        s3Url,
        s3Key,
        size,
        fileType: 'image/avif',
        assetId: `${assetId}-preview`
    };
}

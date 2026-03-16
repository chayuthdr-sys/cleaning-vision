import * as Minio from 'minio';

const minioClient = new Minio.Client({
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: parseInt(process.env.MINIO_PORT || '9000', 10),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    // Force path style for internal docker dns (http://minio:9000/bucket/file) 
    // instead of virtual host style (http://bucket.minio:9000/file)
    pathStyle: true
});

const BUCKET_NAME = process.env.MINIO_BUCKET_NAME || 'cleaning-standards';

export async function ensureBucketExists() {
    try {
        const exists = await minioClient.bucketExists(BUCKET_NAME);
        if (!exists) {
            await minioClient.makeBucket(BUCKET_NAME, 'us-east-1');

            // Set policy to public read for images
            const policy = {
                Version: '2012-10-17',
                Statement: [
                    {
                        Effect: 'Allow',
                        Principal: { AWS: ['*'] },
                        Action: ['s3:GetObject'],
                        Resource: [`arn:aws:s3:::${BUCKET_NAME}/*`],
                    },
                ],
            };
            await minioClient.setBucketPolicy(BUCKET_NAME, JSON.stringify(policy));
            console.log(`Bucket ${BUCKET_NAME} created and policy set.`);
        }
    } catch (err) {
        console.error('Error creating bucket:', err);
    }
}

// Function to upload file (Buffer or Stream)
export async function uploadImage(file: Buffer, fileName: string, contentType: string) {
    await ensureBucketExists();
    await minioClient.putObject(BUCKET_NAME, fileName, file, file.length, {
        'Content-Type': contentType
    });
    // Return the URL
    // For clients to access the image, we need the PUBLIC URL, not the internal docker network URL (minio:9000).
    // If MINIO_PUBLIC_URL is set (e.g. http://localhost:9000), use that. Otherwise fallback.
    const baseUrl = process.env.MINIO_PUBLIC_URL || 'http://localhost:9000';
    return `${baseUrl}/${BUCKET_NAME}/${fileName}`;
}

export async function deleteImage(fileName: string) {
    await ensureBucketExists();
    try {
        await minioClient.removeObject(BUCKET_NAME, fileName);
        console.log(`Deleted ${fileName} from MinIO`);
    } catch (error) {
        console.error('Error deleting image:', error);
        // We log but don't throw, to avoid breaking the main flow if cleanup fails
    }
}

export { minioClient };

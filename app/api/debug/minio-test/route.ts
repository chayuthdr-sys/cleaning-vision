
import { NextResponse } from 'next/server';
import { uploadImage, deleteImage } from '@/app/lib/minio';

export async function GET() {
    console.log('[Debug API] Starting MinIO connectivity test...');
    const testContent = Buffer.from(`Self-test at ${new Date().toISOString()}`);
    const fileName = `debug-test-${Date.now()}.txt`;

    try {
        console.log(`[Debug API] Uploading ${fileName}...`);
        const url = await uploadImage(testContent, fileName, 'text/plain');
        console.log('[Debug API] Upload success! URL:', url);

        console.log('[Debug API] Deleting test file...');
        await deleteImage(fileName);
        console.log('[Debug API] Delete success!');

        return NextResponse.json({
            success: true,
            message: 'MinIO connectivity verified successfully',
            url: url
        });
    } catch (error: any) {
        console.error('[Debug API] Test failed:', error);
        return NextResponse.json({
            success: false,
            error: error.message,
            details: error
        }, { status: 500 });
    }
}

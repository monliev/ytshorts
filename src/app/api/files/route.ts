import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const filePath = searchParams.get('path');

    if (!filePath) {
        return NextResponse.json({ error: 'Path is required' }, { status: 400 });
    }

    try {
        const absolutePath = path.resolve(filePath);

        // Security check: ensure the file exists and is readable
        if (!fs.existsSync(absolutePath)) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        const fileBuffer = fs.readFileSync(absolutePath);

        // Determine content type based on extension
        const ext = path.extname(absolutePath).toLowerCase();
        let contentType = 'application/octet-stream';
        if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
            contentType = `image/${ext.replace('.', '') === 'jpg' ? 'jpeg' : ext.replace('.', '')}`;
        } else if (ext === '.mp3') {
            contentType = 'audio/mpeg';
        } else if (ext === '.mp4') {
            contentType = 'video/mp4';
        }

        return new NextResponse(fileBuffer, {
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'no-cache',
            },
        });
    } catch (error: any) {
        console.error('File serving error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

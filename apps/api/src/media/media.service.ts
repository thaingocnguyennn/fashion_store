import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { extname, join } from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

@Injectable()
export class MediaService {
  constructor(private readonly configService: ConfigService) {}

  async uploadImage(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Unsupported image type. Allowed: jpg, png, webp, avif',
      );
    }

    const ext = extname(file.originalname) || '.jpg';
    const fileName = `${Date.now()}-${randomUUID()}${ext}`;

    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );
    const bucket =
      this.configService.get<string>('SUPABASE_STORAGE_BUCKET') || 'products';

    if (supabaseUrl && supabaseKey) {
      return this.uploadToSupabase(
        supabaseUrl.replace(/\/$/, ''),
        supabaseKey,
        bucket,
        fileName,
        file,
      );
    }

    return this.saveLocally(fileName, file);
  }

  private async uploadToSupabase(
    supabaseUrl: string,
    serviceKey: string,
    bucket: string,
    fileName: string,
    file: Express.Multer.File,
  ) {
    const objectPath = `products/${fileName}`;
    const uploadUrl = `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`;

    const headers: Record<string, string> = {
      apikey: serviceKey,
      'Content-Type': file.mimetype,
      'x-upsert': 'true',
    };

    // Legacy service_role JWT keys require Authorization Bearer; new sb_secret_ keys must NOT be sent as Bearer tokens
    if (!serviceKey.startsWith('sb_secret_')) {
      headers.Authorization = `Bearer ${serviceKey}`;
    }

    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers,
      body: new Uint8Array(file.buffer),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new InternalServerErrorException(
        `Supabase upload failed (${res.status}): ${text}`,
      );
    }

    return {
      url: `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`,
      storage: 'supabase' as const,
    };
  }

  private async saveLocally(fileName: string, file: Express.Multer.File) {
    const uploadDir = join(process.cwd(), 'uploads');
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, fileName), file.buffer);

    const port = this.configService.get<string>('PORT') || '4000';
    const publicBase =
      this.configService.get<string>('API_PUBLIC_URL') ||
      `http://localhost:${port}`;

    return {
      url: `${publicBase.replace(/\/$/, '')}/uploads/${fileName}`,
      storage: 'local' as const,
    };
  }
}

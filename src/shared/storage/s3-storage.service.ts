import { randomUUID } from 'node:crypto';

import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { ImageFolder, UploadableFile } from '@/src/types/storage.types.js';
import type { StorageService } from './storage.port.js';

@Injectable()
export class S3StorageService implements StorageService {
	private readonly logger = new Logger(S3StorageService.name);
	private readonly client: S3Client;
	private readonly bucket: string;
	private readonly publicBaseUrl: string;

	constructor(private readonly config: ConfigService) {
		const accountId = this.config.getOrThrow<string>('STORAGE_ACCOUNT_ID');
		const endpoint =
			this.config.get<string>('STORAGE_ENDPOINT') ||
			`https://${accountId}.r2.cloudflarestorage.com`;
		const region = this.config.get<string>('STORAGE_REGION', 'auto');
		const accessKeyId = this.config.getOrThrow<string>('STORAGE_ACCESS_KEY_ID');
		const secretAccessKey = this.config.getOrThrow<string>('STORAGE_ACCESS_KEY_SECRET');

		this.bucket = this.config.get<string>('STORAGE_BUCKET', 'stayke');
		this.publicBaseUrl = (
			this.config.get<string>('STORAGE_PUBLIC_URL') || `${endpoint}/${this.bucket}`
		).replace(/\/+$/, '');

		this.client = new S3Client({
			endpoint,
			region,
			credentials: { accessKeyId, secretAccessKey },
		});
	}

	buildPublicUrl(key: string): string {
		return `${this.publicBaseUrl}/${key}`;
	}

	async uploadImage(file: UploadableFile, folder: ImageFolder): Promise<string> {
		const key = this.buildKey(folder, file.filename);

		await this.client.send(
			new PutObjectCommand({
				Bucket: this.bucket,
				Key: key,
				Body: file.buffer,
				ContentType: file.mimetype,
			}),
		);

		return key;
	}

	private buildKey(folder: ImageFolder, filename: string): string {
		const sanitized = filename
			.toLowerCase()
			.replace(/[^a-z0-9._-]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 100);

		const safeName = sanitized || 'image';

		// biome-ignore lint/nursery/noBaseToString: folder is a string union type, false positive
		return `${folder}/${String(randomUUID())}-${safeName}`;
	}

	async replaceImage(
		file: UploadableFile,
		folder: ImageFolder,
		existingKey: string,
	): Promise<string> {
		const newKey = await this.uploadImage(file, folder);

		if (existingKey) {
			try {
				await this.deleteImage(existingKey);
			} catch (error) {
				this.logger.warn(`No se pudo eliminar la imagen anterior: ${existingKey}`, error);
			}
		}

		return newKey;
	}

	async deleteImage(key: string): Promise<void> {
		await this.client.send(
			new DeleteObjectCommand({
				Bucket: this.bucket,
				Key: key,
			}),
		);
	}
}

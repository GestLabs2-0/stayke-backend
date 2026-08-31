import type { ImageFolder, UploadableFile } from '@/src/types/storage.types.js';

export interface StorageService {
	/** Genera la URL pública a partir de la key almacenada en DB */
	buildPublicUrl(key: string): string;

	/** Sube una imagen al bucket y devuelve la key */
	uploadImage(file: UploadableFile, folder: ImageFolder): Promise<string>;

	/** Sube una nueva imagen y elimina la anterior. Devuelve la nueva key */
	replaceImage(
		file: UploadableFile,
		folder: ImageFolder,
		existingKey: string,
	): Promise<string>;

	/** Elimina una imagen del bucket por su key */
	deleteImage(key: string): Promise<void>;
}

export type ImageFolder = 'properties' | 'bookings' | 'avatars';

export type UploadableFile = {
	buffer: Buffer;
	filename: string;
	mimetype: string;
};

export type ImageFolder = 'properties' | 'bookings';

export type UploadableFile = {
	buffer: Buffer;
	filename: string;
	mimetype: string;
};

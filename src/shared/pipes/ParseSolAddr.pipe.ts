import {
	ArgumentMetadata,
	BadRequestException,
	Injectable,
	PipeTransform,
} from '@nestjs/common';
import { address } from '@solana/kit';

@Injectable()
export class ParseSolAddrPipe implements PipeTransform {
	readonly message: string;
	constructor(message?: string) {
		this.message = message ?? 'Address de solana no es valida';
	}

	transform(value: unknown, _metadata: ArgumentMetadata) {
		if (value === undefined || value === null) {
			return value;
		}
		if (typeof value === 'string') {
			try {
				return address(value);
			} catch {
				throw new BadRequestException(this.message);
			}
		}
		throw new BadRequestException(this.message);
	}
}

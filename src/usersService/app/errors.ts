export class DomainError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'DomainError';
	}
}

export class EmailAlreadyExistsError extends DomainError {
	constructor(email?: string) {
		super(`Email ${email} is already registered`);
		this.name = 'EmailAlreadyExistsError';
	}
}

export class UserAlreadyExistsError extends DomainError {
	constructor(owner: string) {
		super(`User with owner ${owner} already exists`);
		this.name = 'UserAlreadyExistsError';
	}
}

export class UserNotFoundError extends DomainError {
	constructor(owner: string) {
		super(`User with owner ${owner} not found`);
		this.name = 'UserNotFoundError';
	}
}

export class InvalidAddressError extends DomainError {
	constructor(address: string) {
		super(`Invalid Solana address: ${address}`);
		this.name = 'InvalidAddressError';
	}
}

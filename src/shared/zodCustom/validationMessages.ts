export const ERROR_MESSAGES = {
	// Solana addresses
	SOLANA_ADDRESS_INVALID: 'La dirección Solana no es válida',
	SOLANA_ADDRESS_MAX_LENGTH: 'La dirección Solana debe tener máximo 44 caracteres',
	// PDAs
	IDENTITY_MAX_LENGTH: 'El PDA de identidad debe tener máximo 44 caracteres',
	REPUTATION_MAX_LENGTH: 'El PDA de reputación debe tener máximo 44 caracteres',
	USER_PROFILE_MAX_LENGTH: 'El PDA de user profile debe tener máximo 44 caracteres',
	ACTIVE_STAY_MAX_LENGTH: 'El PDA de estadía activa debe tener máximo 44 caracteres',
	// Profile
	NAME_MAX_LENGTH: 'El nombre debe tener máximo 30 caracteres',
	LAST_NAME_MAX_LENGTH: 'El apellido debe tener máximo 30 caracteres',
	DATE_OF_BIRTH_INVALID: 'La fecha de nacimiento debe tener un formato de fecha válido',
	EMAIL_INVALID: 'El email no tiene un formato válido',
	// Amounts
	DEPOSITED_NOT_NEGATIVE: 'El número de depósito no puede ser negativo',
	LENDING_NOT_NEGATIVE: 'El número de lending no puede ser negativo',
	STAKED_NOT_NEGATIVE: 'El número de staked no puede ser negativo',
	// Listings
	LISTINGS_INT: 'El número de listados debe ser un entero',
	LISTINGS_NOT_NEGATIVE: 'El número de listados no puede ser negativo',
	LISTINGS_MAX: 'El número de listados no puede superar 65,535',
	// Auth
	SIGNATURE_REQUIRED: 'La firma es requerida',
	SIGNATURE_INVALID: 'La signature no es valida',
	// Nonce & tokens
	NONCE_MAX_LENGTH: 'El nonce debe tener máximo 64 caracteres',
	NONCE_MESSAGE_MAX_LENGTH: 'El mensaje a firmar no puede superar los 2048 caracteres',
	ACCESS_TOKEN_MAX_LENGTH: 'El token de acceso no puede superar los 2048 caracteres',
	REFRESH_TOKEN_MAX_LENGTH:
		'El token de actualización no puede superar los 2048 caracteres',
	REFRESH_TOKEN_256_MAX_LENGTH: 'El refresh token no puede superar los 256 caracteres',
} as const;

export const PROPERTIES_ERRORS = {
	image: {
		buffer: 'El archivo debe ser un buffer valido',
		filename: 'El archivo debe tener un nombre',
		mimetype: 'Solo se permiten imagenes JPEG o PNG',
		size: 'La imagen no puede superar los 5 MiB',
		describe: 'Imagen de portada de la mision (JPEG o PNG, maximo 5 MiB)',
	},
	pda: {
		max: 'Máximo 44 caracteres para el address de la pda',
	},
	hostId: {
		max: 'Máximo 44 caracteres para el address del hostId',
	},
	title: {
		notString: 'El título debe ser una cadena de texto',
		max: 'El título debe tener máximo 255 caracteres',
	},
	description: {
		notString: 'La descripción debe ser una cadena de texto',
	},
	propertyType: {
		invalid: "El tipo de propiedad debe ser 'casa', 'apto', 'cabaña' u 'otro'",
	},
	countryCode: {
		notString: 'El código de país debe ser una cadena de texto',
		length: 'El código de país debe tener exactamente 2 caracteres',
	},
	city: {
		notString: 'La ciudad debe ser una cadena de texto',
		max: 'La ciudad debe tener máximo 100 caracteres',
	},
	state: {
		notString: 'El estado debe ser una cadena de texto',
		max: 'El estado debe tener máximo 100 caracteres',
	},
	address: {
		notString: 'La dirección debe ser una cadena de texto',
	},
	addressHint: {
		notString: 'La referencia de dirección debe ser una cadena de texto',
	},
	latitude: {
		notNumber: 'La latitud debe ser un número',
		min: 'La latitud no puede ser menor a -90',
		max: 'La latitud no puede ser mayor a 90',
	},
	longitude: {
		notNumber: 'La longitud debe ser un número',
		min: 'La longitud no puede ser menor a -180',
		max: 'La longitud no puede ser mayor a 180',
	},
	maxGuest: {
		notNumber: 'El número máximo de huéspedes debe ser un número',
		int: 'El número máximo de huéspedes debe ser un entero',
		min: 'El número máximo de huéspedes debe ser al menos 1',
		max: 'El número máximo de huéspedes no puede superar 32.767',
	},
	bedrooms: {
		notNumber: 'El número de habitaciones debe ser un número',
		int: 'El número de habitaciones debe ser un entero',
		min: 'El número de habitaciones no puede ser negativo',
		max: 'El número de habitaciones no puede superar 32.767',
	},
	bathrooms: {
		notNumber: 'El número de baños debe ser un número',
		int: 'El número de baños debe ser un entero',
		min: 'El número de baños no puede ser negativo',
		max: 'El número de baños no puede superar 32.767',
	},
	price: {
		notNumber: 'El precio debe ser un número',
		min: 'El precio no puede ser negativo',
	},
	minNights: {
		notNumber: 'El mínimo de noches debe ser un número',
		int: 'El mínimo de noches debe ser un entero',
		min: 'El mínimo de noches debe ser al menos 1',
		max: 'El mínimo de noches no puede superar 32.767',
	},
	maxNights: {
		notNumber: 'El máximo de noches debe ser un número',
		int: 'El máximo de noches debe ser un entero',
		min: 'El máximo de noches debe ser al menos 1',
		max: 'El máximo de noches no puede superar 32.767',
	},
	checkinTime: {
		format: 'La hora de check-in debe tener el formato HH:mm',
	},
	checkoutTime: {
		format: 'La hora de check-out debe tener el formato HH:mm',
	},
	houseRules: {
		notString: 'Las reglas de la casa deben ser una cadena de texto',
	},
	id: {
		int: 'El id debe ser un entero',
		positive: 'El id debe ser un número positivo',
	},
	hashedValue: {
		notString: 'El valor hasheado debe ser una cadena de texto',
		length: 'El valor hasheado debe tener exactamente 64 caracteres',
	},
	imageKey: {
		notString: 'La clave de la imagen debe ser una cadena de texto',
	},
	isActive: {
		notBoolean: 'El estado de actividad debe ser un booleano',
	},
	blockChainExists: {
		notBoolean: 'La existencia en blockchain debe ser un booleano',
	},
};

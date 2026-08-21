export const REVIEW_ERRORS = {
	userPda: {
		max: 'Máximo 44 caracteres para el address del userPda',
	},
	bookingPda: {
		max: 'Máximo 44 caracteres para el address del bookingPda',
	},
	propertyPda: {
		max: 'Máximo 44 caracteres para el address del propertyPda',
	},
	reviewerPda: {
		max: 'Máximo 44 caracteres para el address del reviewerPda',
	},
	isHostReview: {
		notBoolean: 'isHostReview debe ser un booleano',
	},
	score: {
		notNumber: 'El score debe ser un número',
		int: 'El score debe ser un entero',
		min: 'El score debe ser al menos 1',
		max: 'El score no puede superar 5',
	},
	comment: {
		notString: 'El comentario debe ser una cadena de texto',
		max: 'El comentario debe tener máximo 1000 caracteres',
	},
	id: {
		int: 'El id debe ser un entero',
		positive: 'El id debe ser un número positivo',
	},
};

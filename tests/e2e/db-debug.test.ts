import { afterAll, beforeAll, describe, it } from 'vitest';

import { startDb, stopDb } from '../utils/test-container.js';

describe('db-debug', () => {
	beforeAll(async () => {
		try {
			console.log('DEBUG: calling startDb...');
			const result = await startDb();
			console.log('DEBUG: startDb succeeded:', typeof result[0], typeof result[1]);
		} catch (err) {
			console.log('DEBUG: startDb ERROR:', err);
			console.log('DEBUG: error name:', (err as Error).name);
			console.log('DEBUG: error message:', (err as Error).message);
			console.log('DEBUG: error stack:', (err as Error).stack?.slice(0, 500));
			throw err;
		}
	}, 60_000);

	afterAll(async () => {
		console.log('DEBUG: afterAll');
	});

	it('works', () => {
		expect(true).toBe(true);
	});
});

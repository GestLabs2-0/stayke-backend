import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

import { createVitestTestConfig } from './create-vitest-test-config.js';

export default defineConfig({
	test: {
		...createVitestTestConfig('e2e'),
		pool: 'forks',
		fileParallelism: true,
		poolOptions: {
			forks: {
				singleFork: false,
			},
		},
	},
	plugins: [swc.vite()],
});

import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

import { createVitestTestConfig } from './create-vitest-test-config.js';

export default defineConfig({
	test: {
		...createVitestTestConfig('e2e'),
		pool: 'forks',
		fileParallelism: true,
		// La config base setea isolate: false; con 4 cores y 8 archivos los forks
		// se reutilizan y los vi.mock (@solana/kit, jwks-rsa) pueden no aplicarse
		// (real module cacheado). Aislar por archivo lo hace determinista.
		isolate: true,
	},
	plugins: [swc.vite()],
});

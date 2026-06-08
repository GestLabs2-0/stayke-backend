import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fixupPluginRules } from '@eslint/compat';
import { FlatCompat } from '@eslint/eslintrc';
import js from '@eslint/js';
import typescriptEslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import eslintPluginNode from 'eslint-plugin-node';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
	baseDirectory: __dirname,
	recommendedConfig: js.configs.recommended,
	allConfig: js.configs.all,
});

export default [
	...compat.extends(
		'eslint:recommended',
		'plugin:@typescript-eslint/strict-type-checked',
		'plugin:@typescript-eslint/stylistic-type-checked',
		'plugin:prettier/recommended',
		'plugin:unicorn/recommended',
		'plugin:import-x/recommended',
		'plugin:import-x/typescript',
	),
	{
		settings: {
			'import-x/parsers': {
				'@typescript-eslint/parser': ['.ts', '.tsx', '.cts', '.mts'],
			},
			'import-x/resolver': {
				node: true,
				typescript: true,
			},
		},
	},
	{
		ignores: [
			'node_modules/',
			'yarn-error.log',
			'.nyc_output',
			'.vscode',
			'.yarn',
			'dist',
			'.env',
			'.DS_Store',
			'.husky',
			'coverage',
			'docker/',
			// 'eslint.config.mjs',
		],
	},
	{
		plugins: {
			'@typescript-eslint': typescriptEslint,
			'simple-import-sort': simpleImportSort,
			node: fixupPluginRules(eslintPluginNode),
		},

		languageOptions: {
			globals: {
				...globals.node,
			},

			parser: tsParser,
			ecmaVersion: 2022,
			sourceType: 'module',

			parserOptions: {
				project: 'tsconfig.json',
			},
		},

		rules: {
			...eslintPluginNode.configs['recommended-module'].rules,
			'simple-import-sort/imports': 'error',
			'simple-import-sort/exports': 'error',
			'unicorn/prefer-module': 'off',
			'unicorn/prefer-top-level-await': 'off',
			'unicorn/prevent-abbreviations': 'off',
			'unicorn/no-null': 'off',

			'unicorn/filename-case': [
				'error',
				{
					cases: {
						kebabCase: true,
						camelCase: true,
						pascalCase: true,
					},
				},
			],

			'no-console': 'warn',
			'no-process-exit': 'off',
			'node/no-missing-import': 'off',
			'node/no-unpublished-import': 'off',
			'@typescript-eslint/no-extraneous-class': 'off',

			'@typescript-eslint/restrict-template-expressions': [
				'error',
				{
					allowNumber: true,
				},
			],
		},
	},
	{
		files: [
			'vitest.config.unit.ts',
			'vitest.config.ts',
			'vitest.config.e2e.ts',
			'tests/utils/mock.ts',
		],
		rules: {
			'node/no-missing-import': 'off',
			'node/no-unpublished-import': 'off',
		},
	},
	{
		files: ['**/*.ts'],

		rules: {
			'simple-import-sort/imports': [
				'error',
				{
					groups: [
						[
							'^(assert|buffer|child_process|cluster|console|constants|crypto|dgram|dns|domain|events|fs|http|https|module|net|os|path|punycode|querystring|readline|repl|stream|string_decoder|sys|timers|tls|tty|url|util|vm|zlib|freelist|v8|process|async_hooks|http2|perf_hooks)(/.*|$)',
						],
						[
							String.raw`^node:.*\u0000$`,
							String.raw`^@?\w.*\u0000$`,
							String.raw`^[^.].*\u0000$`,
							String.raw`^\..*\u0000$`,
						],
						[String.raw`^\u0000`],
						['^node:'],
						[String.raw`^@?\w`],
						['^@/src', '^@/tests', '^@/shared', String.raw`^\.`],
						['^'],
						[String.raw`^\.`],
					],
				},
			],
			'@typescript-eslint/consistent-type-definitions': 'off',
		},
	},
	...compat.extends('plugin:@typescript-eslint/disable-type-checked').map(config => ({
		...config,
		files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
	})),
	{
		files: ['tests/**', 'tasks/**'],

		rules: {
			'no-console': 'off',
			'@typescript-eslint/no-empty-function': 'warn',
		},
	},
	{
		files: ['scripts/migrate.ts'],
		rules: {
			'no-console': 'off',
			'import-x/no-named-as-default-member': 'off',
		},
	},
	{
		files: ['src/shared/database/migrations/*.ts'],
		rules: {
			'unicorn/filename-case': 'off',
		},
	},
];

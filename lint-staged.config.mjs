const config = {
	'**/*.{ts?(x),mts}': () => 'tsc -p tsconfig.prod.json --noEmit',
	'*.{js,jsx,mjs,cjs,ts,tsx,mts}': ['yarn format', 'yarn lint:fix'],
};

export default config;

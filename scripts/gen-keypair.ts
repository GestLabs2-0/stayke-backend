import { readFileSync } from 'node:fs';

import { generateKeyPairSigner, getBase58Decoder, writeKeyPairSigner } from '@solana/kit';

async function main() {
	const signer = await generateKeyPairSigner(true);
	const _address = signer.address;

	await writeKeyPairSigner(signer, './scripts/devnet-keypair.json');
	const keypairBytes = new Uint8Array(
		JSON.parse(readFileSync('./scripts/devnet-keypair.json', 'utf-8')),
	);
	// Decoder va de bytes → string base58
	const _secretBase58 = getBase58Decoder().decode(keypairBytes);
}

// biome-ignore lint/suspicious/noConsole: script entrypoint for error logging
main().catch(console.error);

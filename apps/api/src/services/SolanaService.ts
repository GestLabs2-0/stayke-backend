import { findConfigPda, getVerifyIdentityInstructionAsync } from "@generated/stayke-core";
import { getSetComputeUnitLimitInstruction } from "@solana-program/compute-budget";
import {
  address,
  appendTransactionMessageInstruction,
  appendTransactionMessageInstructions,
  assertIsSendableTransaction,
  assertIsTransactionWithinSizeLimit,
  compileTransaction,
  createClient,
  createKeyPairSignerFromBytes,
  createTransactionMessage,
  estimateComputeUnitLimitFactory,
  getSignatureFromTransaction,
  KeyPairSigner,
  pipe,
  Rpc,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  SimulateTransactionApi,
  TransactionMessage,
  TransactionMessageWithFeePayer,
} from "@solana/kit";
import { rpcAirdrop, solanaRpcConnection, solanaRpcSubscriptionsConnection } from "@solana/kit-plugin-rpc";
import fs from "fs/promises";

import { SOLANA, STAYKE } from "#constants.js";

export type EstimateComputeLimitTxReturn = ReturnType<typeof estimateComputeLimitTx>;

export type SendAndConfirmTransactionWithBlockhashLifetimeFunction = ReturnType<typeof sendAndConfirmTransactionFactory>;

export type SolanaClient = ReturnType<typeof createSolanaClient>;
/**
 * A service class for interacting with the Solana blockchain.
 * This class include methods to listen to events, send transactions, and query the blockchain for data.
 * */
export class SolanaService {
  private client: SolanaClient;
  private estimateComputeLimitTx: EstimateComputeLimitTxReturn;
  private keypair: KeyPairSigner;
  private sendAndConfirm: SendAndConfirmTransactionWithBlockhashLifetimeFunction;

  constructor(
    keypair: KeyPairSigner,
    client: SolanaClient,
    sendAndConfirm: SendAndConfirmTransactionWithBlockhashLifetimeFunction,
    estimateComputeLimitTx: EstimateComputeLimitTxReturn,
  ) {
    this.keypair = keypair;
    this.client = client;
    this.sendAndConfirm = sendAndConfirm;
    this.estimateComputeLimitTx = estimateComputeLimitTx;
  }

  static async build(keypairPath: string, rpcUrl: string, wsUrl: string): Promise<SolanaService> {
    const keypairFile = await fs.readFile(keypairPath, "utf-8");

    const keypairBytes = new Uint8Array(JSON.parse(keypairFile));
    const keypair = await createKeyPairSignerFromBytes(keypairBytes)
      .then((keypair) => keypair)
      .catch((error: unknown) => {
        console.log("Error creating keypair in Solana Service: ", error);
        throw error;
      });

    const client = createSolanaClient(rpcUrl, wsUrl);

    const sendAndConfirm = sendAndConfirmTransactionFactory({
      rpc: client.rpc,
      rpcSubscriptions: client.rpcSubscriptions,
    });

    return new SolanaService(keypair, client, sendAndConfirm, estimateComputeLimitTx(client.rpc));
  }

  async getLastBlockhash() {
    try {
      const blockhash = await this.client.rpc.getLatestBlockhash().send();
      return blockhash;
    } catch (error) {
      console.error("Error fetching latest blockhash: ", error);
      throw error;
    }
  }

  // Example method to listen to events on the Solana blockchain
  listenToEvents() {
    // Implementation for listening to events
  }

  async verifyUser(identity: string, userProfile: string) {
    try {
      // const signer = createNoopSigner(this.keypair.address);
      const configPda = await findConfigPda();

      const verifyInstruction = await getVerifyIdentityInstructionAsync({
        authority: this.keypair,
        config: configPda[0],
        identity: address(identity),
        userProfile: address(userProfile),
      });

      const { value: latestBlockhash } = await this.getLastBlockhash();

      const transaction = await pipe(
        createTransactionMessage({ version: 0 }),
        (tx) => setTransactionMessageFeePayerSigner(this.keypair, tx),
        (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        (tx) => appendTransactionMessageInstructions([verifyInstruction], tx),
        (tx) => this.estimateComputeLimitTx(tx),
      );

      const compiledTx = compileTransaction(transaction);

      assertIsTransactionWithinSizeLimit(compiledTx);
      const signatures = await this.keypair.signTransactions([compiledTx]);
      const signedTx = {
        ...compiledTx,
        signatures: {
          ...compiledTx.signatures,
          ...signatures[0],
        },
      };

      assertIsSendableTransaction(signedTx);

      const transactionSignature = getSignatureFromTransaction(signedTx);
      await this.sendAndConfirm(signedTx, { commitment: "confirmed" });

      console.log("Transaction sent with signature: ", transactionSignature);
      return true;
    } catch (error) {
      console.log("Error in verifyUser: ", error);
      return false;
    }
  }
}
export function createSolanaClient(rpcUrl: string, wsUrl: string) {
  return createClient().use(solanaRpcConnection(rpcUrl)).use(solanaRpcSubscriptionsConnection(wsUrl)).use(rpcAirdrop());
}
export function estimateComputeLimitTx(rpc: Rpc<SimulateTransactionApi>) {
  const estimateComputeUnitLimit = estimateComputeUnitLimitFactory({ rpc });

  // Estimate compute units.
  return async <T extends TransactionMessage & TransactionMessageWithFeePayer>(transactionMessage: T) => {
    const computeUnitsEstimate = await estimateComputeUnitLimit(transactionMessage);
    return appendTransactionMessageInstruction(getSetComputeUnitLimitInstruction({ units: computeUnitsEstimate }), transactionMessage);
  };
}

export let GlobalSolanaService: SolanaService = {} as SolanaService;
let initialized = false;

export async function initSolanaService() {
  if (!initialized) {
    GlobalSolanaService = await SolanaService.build(STAYKE.STAYKE_CORE_AUTHORITY_PATH, SOLANA.RPC_URL, SOLANA.WS_URL);
    initialized = true;
  }

  return GlobalSolanaService;
}

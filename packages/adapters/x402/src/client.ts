import { wrapFetchWithPayment, x402Client } from "@x402/fetch";
import { ExactEvmScheme, toClientEvmSigner } from "@x402/evm";
import { createPublicClient, http, type Chain } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia, base } from "viem/chains";

export interface X402Config {
  wallet_private_key: string;
  network: string;
  facilitator_url?: string;
}

const CHAIN_MAP: Record<string, Chain> = {
  "base-sepolia": baseSepolia,
  base: base,
};

const NETWORK_ID_MAP: Record<string, `${string}:${string}`> = {
  "base-sepolia": "eip155:84532",
  base: "eip155:8453",
};

export async function createClient(config: X402Config): Promise<typeof globalThis.fetch> {
  const chain = CHAIN_MAP[config.network];
  if (!chain) {
    throw new Error(`Unsupported x402 network: ${config.network}. Supported: ${Object.keys(CHAIN_MAP).join(", ")}`);
  }

  const account = privateKeyToAccount(config.wallet_private_key as `0x${string}`);

  const publicClient = createPublicClient({
    chain,
    transport: http(),
  });

  const signer = toClientEvmSigner(
    {
      address: account.address,
      signTypedData: (msg) =>
        account.signTypedData({
          domain: msg.domain as Record<string, unknown>,
          types: msg.types as Record<string, Array<{ name: string; type: string }>>,
          primaryType: msg.primaryType,
          message: msg.message,
        }),
    },
    publicClient,
  );

  const networkId = NETWORK_ID_MAP[config.network]!;
  const client = new x402Client().register(networkId, new ExactEvmScheme(signer));

  return wrapFetchWithPayment(globalThis.fetch, client);
}

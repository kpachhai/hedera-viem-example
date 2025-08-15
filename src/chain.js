import { defineChain } from "viem";

const RPC_URL = process.env.RPC_URL || "https://testnet.hashio.io/api";
const HASHSCAN_URL = process.env.HASHSCAN_URL || "https://hashscan.io/testnet";

export const hederaTestnet = defineChain({
  id: 296,
  name: "Hedera Testnet",
  nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
  rpcUrls: {
    default: { http: [RPC_URL] },
    public: { http: [RPC_URL] }
  },
  blockExplorers: {
    default: { name: "HashScan", url: HASHSCAN_URL }
  }
});

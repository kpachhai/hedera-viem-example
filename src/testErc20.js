// Usage:
// 1) Copy .env.example to .env and fill in TOKEN_ADDRESS and ACCOUNT_ADDRESS
// 2) To mint, set DO_MINT=true
// 3) npm start

import "dotenv/config";
import { createPublicClient, createWalletClient, getAddress, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "./chain.js";
import { erc20Abi } from "./erc20Abi.js";

const RPC_URL = process.env.RPC_URL || "https://testnet.hashio.io/api";
const HASHSCAN_URL = process.env.HASHSCAN_URL || "https://hashscan.io/testnet";

const TOKEN_ADDRESS = process.env.TOKEN_ADDRESS;
const ACCOUNT_ADDRESS = process.env.ACCOUNT_ADDRESS;
const ACCOUNT_PRIVATE_KEY = process.env.ACCOUNT_PRIVATE_KEY || "";

const DO_MINT = /^true$/i.test(process.env.DO_MINT || "");

function assertEnv() {
  if (!TOKEN_ADDRESS) throw new Error("Missing TOKEN_ADDRESS in .env");
  if (!ACCOUNT_ADDRESS) throw new Error("Missing ACCOUNT_ADDRESS in .env");

  if (DO_MINT && !ACCOUNT_PRIVATE_KEY) {
    throw new Error("DO_MINT=true but ACCOUNT_PRIVATE_KEY is missing");
  }
}

function normalizeAddress(addr, label) {
  try {
    return getAddress(addr);
  } catch {
    throw new Error(
      `Invalid ${label} (${addr}). Must be a 0x-prefixed EVM address.`
    );
  }
}

function explorerTxUrl(hash) {
  return `${HASHSCAN_URL.replace(/\/$/, "")}/transaction/${hash}`;
}

async function main() {
  assertEnv();

  const token = normalizeAddress(TOKEN_ADDRESS, "TOKEN_ADDRESS");
  const accountAddr = normalizeAddress(ACCOUNT_ADDRESS, "ACCOUNT_ADDRESS");

  const publicClient = createPublicClient({
    chain: hederaTestnet,
    transport: http(RPC_URL, {
      batch: false,
      retryCount: 5,
      timeout: 20_000
    })
  });

  console.log("RPC URL:", RPC_URL);
  const chainId = await publicClient.getChainId();
  console.log("Connected chainId:", chainId);

  const blockNumber = await publicClient.getBlockNumber();
  console.log("Latest block:", blockNumber);

  // Read: balanceOf(ACCOUNT_ADDRESS)
  const balanceBefore = await publicClient.readContract({
    address: token,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [accountAddr]
  });
  console.log(`balanceOf(${accountAddr}) (raw):`, balanceBefore.toString());

  if (!DO_MINT) {
    return;
  }

  // Write: mint(to, amountRaw)
  const to = normalizeAddress(ACCOUNT_ADDRESS, "MINT_TO");
  const amountRaw = BigInt(1000000000000000000);

  const account = privateKeyToAccount(ACCOUNT_PRIVATE_KEY);
  const walletClient = createWalletClient({
    account,
    chain: hederaTestnet,
    transport: http(RPC_URL, {
      batch: false,
      retryCount: 5,
      timeout: 20_000
    })
  });

  if (account.address !== accountAddr) {
    console.warn(
      `Warning: ACCOUNT_ADDRESS (${accountAddr}) does not match address derived from ACCOUNT_PRIVATE_KEY (${account.address}).`
    );
  }

  try {
    const { request } = await publicClient.simulateContract({
      address: token,
      abi: erc20Abi,
      functionName: "mint",
      args: [to, amountRaw],
      account
    });

    const hash = await walletClient.writeContract(request);
    console.log(`mint submitted: ${hash}`);
    console.log(`Explorer: ${explorerTxUrl(hash)}`);

    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    console.log(
      `mint confirmed. Block: ${receipt.blockNumber} Status: ${receipt.status}`
    );
  } catch (err) {
    console.error("mint failed:", err?.shortMessage || err?.message || err);
    if (err?.cause) console.error("Cause:", err.cause);
    process.exit(1);
  }

  // Verify with another balanceOf read for the 'to' address
  const newBal = await publicClient.readContract({
    address: token,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [to]
  });
  console.log(`After mint - balanceOf(${to}) (raw):`, newBal.toString());
}

main().catch((err) => {
  console.error("Error encountered:");
  console.error(err);
  if (err?.cause) console.error("Cause:", err.cause);
  process.exit(1);
});

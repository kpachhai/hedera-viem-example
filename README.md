# viem-hedera-erc20-balanceof-mint

Minimal Node + viem setup to test ONLY two ERC-20 operations on Hedera Testnet (Hashio RPC):

- balanceOf (read)
- mint (write)

## Prerequisites

- Node.js 22.17+
- npm (or pnpm/yarn)
- If you plan to mint, your signer must have HBAR on testnet for gas and be authorized to mint on the ERC-20 (e.g., Ownable/AccessControl).

## Install

1. Create a new directory and put these files in it (or clone if you pushed them somewhere).
2. Install dependencies:

```bash
npm install
```

## Configure

1. Copy the example env file:

```bash
cp .env.example .env
```

2. Set values in `.env`:

Required for reads:

- `RPC_URL`: leave as `https://testnet.hashio.io/api`
- `TOKEN_ADDRESS`: ERC-20 contract EVM address (0x...)
- `ACCOUNT_ADDRESS`: the EVM address to check `balanceOf`

Optional for mint:

- `DO_MINT=true`
- `ACCOUNT_PRIVATE_KEY`: private key of the signer (must be allowed to mint)

Notes:

- This project interacts only with `balanceOf` and `mint`. No name/symbol/decimals/approve/transfer calls are used.
- Use 0x-prefixed EVM addresses, not Hedera IDs like `0.0.x`.

## Run

Reads only:

```bash
npm start
```

Reads + mint:

```bash
# in .env, set DO_MINT=true and provide ACCOUNT_PRIVATE_KEY and MINT_AMOUNT_RAW
npm start
```

Example output:

```
RPC URL: https://testnet.hashio.io/api
Connected chainId: 296
Latest block: 23612794n
balanceOf(0x...) (raw): 0
mint submitted: 0x...
Explorer: https://hashscan.io/testnet/transaction/0x...
mint confirmed. Block: 23612799n Status: success
After mint - balanceOf(0x...) (raw): 1000000000000000000
```

## Troubleshooting

- Invalid address: ensure all addresses are 0x-prefixed EVM addresses.
- Mint fails:
  - Ensure the contract exposes `mint(address,uint256)` and your signer is authorized.
  - Ensure your signer has HBAR for gas on Hedera Testnet.
- If you need to specify amounts in whole tokens, manually convert to raw units based on token decimals (e.g., 1 token at 18 decimals = 1e18).

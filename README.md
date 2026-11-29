# Demo NFT — ERC-721 mint contract + wallet-connect frontend

A small, self-contained NFT project built as a portfolio piece. It has two parts:

1. **`contracts/DemoNFT.sol`** — an ERC-721 contract (built on OpenZeppelin) that
   mints real tokens on-chain, with a max supply, a per-wallet cap, a fixed mint
   price, a sale on/off switch, and an owner-only withdraw.
2. **`frontend/`** — a plain HTML/CSS/JS page that connects MetaMask, makes sure
   you're on the Sepolia testnet, reads the live price and supply from the
   contract, and calls `mint()`.

It runs on a **testnet only** — no real money is involved.

## What each part shows

- **Solidity:** a readable ERC-721 with the guardrails a real mint needs, and
  every `require` carries a message so a failed mint explains itself.
- **Testing:** `test/DemoNFT.test.js` — 11 tests in JavaScript covering minting,
  payment checks, both caps, owner-only controls, `tokenURI`, and withdraw.
- **Frontend web3:** `frontend/app.js` wires up MetaMask with ethers.js —
  connect, chain switching, reading contract state, and sending the mint
  transaction, with wallet errors surfaced to the user.

## Running the tests

```bash
npm install
npx hardhat test
```

Expected:

```
  DemoNFT
    deployment
      ✔ sets name, symbol and config
    mint
      ✔ reverts when the sale is not active
      ✔ mints when the sale is open and payment is exact
      ✔ reverts on incorrect payment
      ✔ enforces the per-wallet cap
      ✔ enforces the max supply
      ✔ builds tokenURI from the base URI
    owner controls
      ✔ lets only the owner toggle the sale
      ✔ lets the owner change the price
      ✔ withdraws the balance to the owner
      ✔ reverts withdraw when there is nothing to withdraw

  11 passing
```

## Deploying to Sepolia (optional)

```bash
cp .env.example .env     # fill in SEPOLIA_RPC_URL and a testnet-only PRIVATE_KEY
npx hardhat run scripts/deploy.js --network sepolia
```

Then paste the deployed address into `CONTRACT_ADDRESS` in `frontend/app.js`,
call `setSaleActive(true)`, and open `frontend/index.html`.

## Notes

- `.env` is gitignored; no keys live in this repo.
- The contract targets the Cancun EVM (required by OpenZeppelin v5).
- Built with Hardhat and OpenZeppelin Contracts v5.

## License

MIT

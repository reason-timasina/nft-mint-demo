import { ethers } from "https://cdn.jsdelivr.net/npm/ethers@6.13.4/dist/ethers.min.js";

// ---------------------------------------------------------------------------
// Config. After you deploy DemoNFT to Sepolia, paste its address here.
// ---------------------------------------------------------------------------
const CONTRACT_ADDRESS = "0x0000000000000000000000000000000000000000";
const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111

// Only the functions this page calls — a real ABI, not a guess.
const ABI = [
  "function mint(uint256 quantity) payable",
  "function mintPrice() view returns (uint256)",
  "function totalSupply() view returns (uint256)",
  "function MAX_SUPPLY() view returns (uint256)",
  "function saleActive() view returns (bool)",
];

const $ = (id) => document.getElementById(id);
const statusEl = $("status");

let provider, signer, contract;
let price = ethers.parseEther("0.01");
let quantity = 1;

function setStatus(msg, kind = "") {
  statusEl.textContent = msg;
  statusEl.className = "status" + (kind ? " " + kind : "");
}

function renderTotal() {
  $("qty").textContent = String(quantity);
  $("total").textContent = ethers.formatEther(price * BigInt(quantity));
}

// Make sure the wallet is on Sepolia; offer to add/switch if not.
async function ensureSepolia() {
  const current = await window.ethereum.request({ method: "eth_chainId" });
  if (current === SEPOLIA_CHAIN_ID) return;
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID }],
    });
  } catch (err) {
    // 4902 = chain not added to the wallet yet.
    if (err && err.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: SEPOLIA_CHAIN_ID,
            chainName: "Sepolia",
            nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://rpc.sepolia.org"],
            blockExplorerUrls: ["https://sepolia.etherscan.io"],
          },
        ],
      });
    } else {
      throw err;
    }
  }
}

async function refreshChainInfo() {
  if (!contract) return;
  try {
    const [onchainPrice, supply, max, active] = await Promise.all([
      contract.mintPrice(),
      contract.totalSupply(),
      contract.MAX_SUPPLY(),
      contract.saleActive(),
    ]);
    price = onchainPrice;
    $("supply").textContent = `${supply} / ${max}`;
    renderTotal();
    if (!active) setStatus("Connected — sale is not open yet", "warn");
    else setStatus("Connected — ready to mint", "ok");
  } catch {
    setStatus("Connected, but couldn't read the contract. Check the address.", "warn");
  }
}

async function connect() {
  if (!window.ethereum) {
    setStatus("No wallet found. Install MetaMask to continue.", "warn");
    return;
  }
  try {
    await ensureSepolia();
    provider = new ethers.BrowserProvider(window.ethereum);
    const accounts = await provider.send("eth_requestAccounts", []);
    signer = await provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    $("wallet").textContent = accounts[0].slice(0, 6) + "…" + accounts[0].slice(-4);
    $("addr").textContent =
      CONTRACT_ADDRESS.slice(0, 6) + "…" + CONTRACT_ADDRESS.slice(-4);
    $("connect").classList.add("hidden");
    $("mint").classList.remove("hidden");
    await refreshChainInfo();
  } catch (err) {
    setStatus(err.shortMessage || err.message || "Connection failed", "warn");
  }
}

async function mint() {
  if (!contract) return;
  try {
    setStatus("Confirm the transaction in your wallet…");
    const tx = await contract.mint(quantity, { value: price * BigInt(quantity) });
    setStatus("Minting… waiting for confirmation");
    await tx.wait();
    setStatus("Minted! 🎉", "ok");
    await refreshChainInfo();
  } catch (err) {
    setStatus(err.shortMessage || err.reason || err.message || "Mint failed", "warn");
  }
}

$("plus").addEventListener("click", () => {
  quantity = Math.min(quantity + 1, 10);
  renderTotal();
});
$("minus").addEventListener("click", () => {
  quantity = Math.max(quantity - 1, 1);
  renderTotal();
});
$("connect").addEventListener("click", connect);
$("mint").addEventListener("click", mint);

// React to wallet account/chain changes.
if (window.ethereum) {
  window.ethereum.on?.("accountsChanged", () => location.reload());
  window.ethereum.on?.("chainChanged", () => location.reload());
}

renderTotal();

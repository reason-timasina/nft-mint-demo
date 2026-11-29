const { ethers } = require("hardhat");

// Deploy script. Reads nothing secret from the code — on a real network the
// account comes from PRIVATE_KEY in your .env (see .env.example).
//
//   npx hardhat run scripts/deploy.js                 # in-memory network
//   npx hardhat run scripts/deploy.js --network sepolia
async function main() {
  const name = "Demo NFT";
  const symbol = "DEMO";
  const maxSupply = 100;
  const maxPerWallet = 5;
  const mintPrice = ethers.parseEther("0.01");
  const baseURI = "ipfs://replace-with-your-cid/";

  const Factory = await ethers.getContractFactory("DemoNFT");
  const nft = await Factory.deploy(
    name,
    symbol,
    maxSupply,
    maxPerWallet,
    mintPrice,
    baseURI
  );
  await nft.waitForDeployment();

  const address = await nft.getAddress();
  console.log("DemoNFT deployed to:", address);
  console.log("Remember to call setSaleActive(true) before minting opens.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

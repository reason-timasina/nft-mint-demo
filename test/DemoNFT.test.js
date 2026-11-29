const { expect } = require("chai");
const { ethers } = require("hardhat");

// Tests are written in JavaScript on purpose: it's the language I actually work
// in, so I can read and explain every line. They cover the happy path and the
// things that should revert.

const NAME = "Demo NFT";
const SYMBOL = "DEMO";
const MAX_SUPPLY = 10n;
const MAX_PER_WALLET = 3n;
const PRICE = ethers.parseEther("0.01");
const BASE_URI = "ipfs://demo/";

async function deploy() {
  const [owner, alice, bob] = await ethers.getSigners();
  const Factory = await ethers.getContractFactory("DemoNFT");
  const nft = await Factory.deploy(
    NAME,
    SYMBOL,
    MAX_SUPPLY,
    MAX_PER_WALLET,
    PRICE,
    BASE_URI
  );
  await nft.waitForDeployment();
  return { nft, owner, alice, bob };
}

describe("DemoNFT", function () {
  describe("deployment", function () {
    it("sets name, symbol and config", async function () {
      const { nft } = await deploy();
      expect(await nft.name()).to.equal(NAME);
      expect(await nft.symbol()).to.equal(SYMBOL);
      expect(await nft.MAX_SUPPLY()).to.equal(MAX_SUPPLY);
      expect(await nft.MAX_PER_WALLET()).to.equal(MAX_PER_WALLET);
      expect(await nft.mintPrice()).to.equal(PRICE);
      expect(await nft.saleActive()).to.equal(false);
    });
  });

  describe("mint", function () {
    it("reverts when the sale is not active", async function () {
      const { nft, alice } = await deploy();
      await expect(
        nft.connect(alice).mint(1, { value: PRICE })
      ).to.be.revertedWith("sale is not active");
    });

    it("mints when the sale is open and payment is exact", async function () {
      const { nft, alice } = await deploy();
      await nft.setSaleActive(true);
      await expect(nft.connect(alice).mint(2, { value: PRICE * 2n }))
        .to.emit(nft, "Minted")
        .withArgs(alice.address, 2, 0);
      expect(await nft.balanceOf(alice.address)).to.equal(2n);
      expect(await nft.totalSupply()).to.equal(2n);
      expect(await nft.ownerOf(0)).to.equal(alice.address);
    });

    it("reverts on incorrect payment", async function () {
      const { nft, alice } = await deploy();
      await nft.setSaleActive(true);
      await expect(
        nft.connect(alice).mint(2, { value: PRICE })
      ).to.be.revertedWith("incorrect ETH sent");
    });

    it("enforces the per-wallet cap", async function () {
      const { nft, alice } = await deploy();
      await nft.setSaleActive(true);
      await expect(
        nft.connect(alice).mint(4, { value: PRICE * 4n })
      ).to.be.revertedWith("would exceed per-wallet cap");
    });

    it("enforces the max supply", async function () {
      const { nft, owner, alice, bob } = await deploy();
      await nft.setSaleActive(true);
      // 4 wallets * 3 = 12 would exceed supply of 10; mint to the cap first.
      const signers = await ethers.getSigners();
      let minted = 0n;
      for (const s of signers) {
        if (minted + MAX_PER_WALLET > MAX_SUPPLY) break;
        await nft.connect(s).mint(MAX_PER_WALLET, { value: PRICE * MAX_PER_WALLET });
        minted += MAX_PER_WALLET;
      }
      expect(await nft.totalSupply()).to.equal(9n);
      // One more wallet minting 3 would push to 12 > 10.
      const nextWallet = signers[3];
      await expect(
        nft.connect(nextWallet).mint(3, { value: PRICE * 3n })
      ).to.be.revertedWith("would exceed max supply");
      // But minting exactly 1 to reach 10 is fine.
      await nft.connect(nextWallet).mint(1, { value: PRICE });
      expect(await nft.totalSupply()).to.equal(10n);
    });

    it("builds tokenURI from the base URI", async function () {
      const { nft, alice } = await deploy();
      await nft.setSaleActive(true);
      await nft.connect(alice).mint(1, { value: PRICE });
      expect(await nft.tokenURI(0)).to.equal(BASE_URI + "0");
    });
  });

  describe("owner controls", function () {
    it("lets only the owner toggle the sale", async function () {
      const { nft, alice } = await deploy();
      await expect(
        nft.connect(alice).setSaleActive(true)
      ).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
    });

    it("lets the owner change the price", async function () {
      const { nft } = await deploy();
      const newPrice = ethers.parseEther("0.02");
      await nft.setMintPrice(newPrice);
      expect(await nft.mintPrice()).to.equal(newPrice);
    });

    it("withdraws the balance to the owner", async function () {
      const { nft, owner, alice } = await deploy();
      await nft.setSaleActive(true);
      await nft.connect(alice).mint(3, { value: PRICE * 3n });

      const before = await ethers.provider.getBalance(owner.address);
      const tx = await nft.withdraw();
      const receipt = await tx.wait();
      const gas = receipt.gasUsed * receipt.gasPrice;
      const after = await ethers.provider.getBalance(owner.address);

      expect(after).to.equal(before + PRICE * 3n - gas);
    });

    it("reverts withdraw when there is nothing to withdraw", async function () {
      const { nft } = await deploy();
      await expect(nft.withdraw()).to.be.revertedWith("nothing to withdraw");
    });
  });
});

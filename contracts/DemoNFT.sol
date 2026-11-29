// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title DemoNFT
 * @notice A small, honest ERC-721 mint contract written as a portfolio example.
 *         It mints real tokens on-chain (unlike a page that only sends ETH to a
 *         wallet), with the usual guardrails: a max supply, a per-wallet cap,
 *         a fixed price, a sale on/off switch, and an owner-only withdraw.
 *
 *         Deliberately kept readable over clever. Every require has a message so
 *         it is clear why a mint would revert.
 */
contract DemoNFT is ERC721Enumerable, Ownable {
    uint256 public immutable MAX_SUPPLY;
    uint256 public immutable MAX_PER_WALLET;
    uint256 public mintPrice;

    bool public saleActive;
    string private _baseTokenURI;

    event Minted(address indexed to, uint256 quantity, uint256 firstTokenId);
    event SaleStateChanged(bool active);
    event MintPriceChanged(uint256 newPrice);

    constructor(
        string memory name_,
        string memory symbol_,
        uint256 maxSupply_,
        uint256 maxPerWallet_,
        uint256 mintPrice_,
        string memory baseTokenURI_
    ) ERC721(name_, symbol_) Ownable(msg.sender) {
        require(maxSupply_ > 0, "max supply must be > 0");
        require(maxPerWallet_ > 0, "per-wallet cap must be > 0");
        MAX_SUPPLY = maxSupply_;
        MAX_PER_WALLET = maxPerWallet_;
        mintPrice = mintPrice_;
        _baseTokenURI = baseTokenURI_;
    }

    /**
     * @notice Mint `quantity` tokens to the caller.
     * @dev Checks sale is open, payment is exact, and both caps are respected,
     *      then mints sequential token ids starting at the current supply.
     */
    function mint(uint256 quantity) external payable {
        require(saleActive, "sale is not active");
        require(quantity > 0, "quantity must be > 0");

        uint256 supply = totalSupply();
        require(supply + quantity <= MAX_SUPPLY, "would exceed max supply");
        require(
            balanceOf(msg.sender) + quantity <= MAX_PER_WALLET,
            "would exceed per-wallet cap"
        );
        require(msg.value == mintPrice * quantity, "incorrect ETH sent");

        uint256 firstTokenId = supply;
        for (uint256 i = 0; i < quantity; i++) {
            _safeMint(msg.sender, supply + i);
        }

        emit Minted(msg.sender, quantity, firstTokenId);
    }

    /// @notice Owner-only mint with no payment, e.g. for a team/reserve allocation.
    function ownerMint(address to, uint256 quantity) external onlyOwner {
        require(quantity > 0, "quantity must be > 0");
        uint256 supply = totalSupply();
        require(supply + quantity <= MAX_SUPPLY, "would exceed max supply");
        for (uint256 i = 0; i < quantity; i++) {
            _safeMint(to, supply + i);
        }
        emit Minted(to, quantity, supply);
    }

    function setSaleActive(bool active) external onlyOwner {
        saleActive = active;
        emit SaleStateChanged(active);
    }

    function setMintPrice(uint256 newPrice) external onlyOwner {
        mintPrice = newPrice;
        emit MintPriceChanged(newPrice);
    }

    function setBaseURI(string calldata baseTokenURI_) external onlyOwner {
        _baseTokenURI = baseTokenURI_;
    }

    /// @notice Send the contract's ETH balance to the owner.
    function withdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "nothing to withdraw");
        (bool ok, ) = payable(owner()).call{value: balance}("");
        require(ok, "withdraw failed");
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }
}

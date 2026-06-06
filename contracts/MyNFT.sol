// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

/**
 * @title MyNFT
 * @dev Marketplace에서 거래되는 ERC-721 NFT.
 * 추가 기능: NFT마다 등급(rarity)을 저장하고 조회한다.
 */
contract MyNFT is ERC721, ERC721Enumerable, ERC721URIStorage, Ownable {
    uint256 private nextTokenId;

    mapping(uint256 => string) private tokenRarity;

    event NFTMinted(uint256 indexed tokenId, address indexed owner, string tokenURI, string rarity);
    event NFTRaritySet(uint256 indexed tokenId, string rarity);

    constructor() ERC721("Marketplace NFT", "MNFT") Ownable(msg.sender) {}

    function mintNFT(address to, string memory uri, string memory rarity) external returns (uint256) {
        require(to != address(0), "Zero address");
        require(bytes(uri).length > 0, "Empty token URI");
        require(bytes(rarity).length > 0, "Empty rarity");

        uint256 tokenId = nextTokenId;
        nextTokenId += 1;

        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        tokenRarity[tokenId] = rarity;

        emit NFTMinted(tokenId, to, uri, rarity);
        emit NFTRaritySet(tokenId, rarity);

        return tokenId;
    }

    function getTokenRarity(uint256 tokenId) external view returns (string memory) {
        _requireOwned(tokenId);
        return tokenRarity[tokenId];
    }

    function totalMinted() external view returns (uint256) {
        return nextTokenId;
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721Enumerable, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721, ERC721Enumerable)
        returns (address)
    {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 value)
        internal
        override(ERC721, ERC721Enumerable)
    {
        super._increaseBalance(account, value);
    }
}

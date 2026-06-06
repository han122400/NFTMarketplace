// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";

/**
 * @title MyNFTMarketplace
 * @dev ERC-20 토큰으로 ERC-721 NFT를 거래하는 에스크로리스 마켓플레이스.
 * 추가 기능: 판매자가 등록된 NFT의 가격을 변경할 수 있다.
 */
contract MyNFTMarketplace is Ownable, IERC721Receiver {
    IERC20 private immutable tokenContract;
    IERC721 private immutable nftContract;

    struct Listing {
        uint256 price;
        address seller;
        bool isListed;
    }

    mapping(uint256 => Listing) public listings;

    uint256 public feePercentage;
    uint256 private constant FEE_DENOMINATOR = 10000;
    address public feeRecipient;

    event NFTListed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event NFTBought(uint256 indexed tokenId, address indexed buyer, uint256 price);
    event ListingCancelled(uint256 indexed tokenId, address indexed seller);
    event ListingPriceUpdated(uint256 indexed tokenId, uint256 oldPrice, uint256 newPrice);
    event FeePercentageUpdated(uint256 newFeePercentage);

    constructor(
        address tokenAddress,
        address nftAddress,
        address initialFeeRecipient,
        uint256 initialFeePercentage
    ) Ownable(msg.sender) {
        require(tokenAddress != address(0), "Zero token address");
        require(nftAddress != address(0), "Zero NFT address");
        require(initialFeeRecipient != address(0), "Zero fee recipient");
        require(initialFeePercentage <= FEE_DENOMINATOR, "Fee too high");

        tokenContract = IERC20(tokenAddress);
        nftContract = IERC721(nftAddress);
        feeRecipient = initialFeeRecipient;
        feePercentage = initialFeePercentage;
    }

    function setFeePercentage(uint256 newFeePercentage) external onlyOwner {
        require(newFeePercentage <= FEE_DENOMINATOR, "Fee too high");
        feePercentage = newFeePercentage;
        emit FeePercentageUpdated(newFeePercentage);
    }

    function listNFT(uint256 tokenId, uint256 price) external {
        require(price > 0, "Price must be greater than zero");
        require(nftContract.ownerOf(tokenId) == msg.sender, "Caller is not NFT owner");
        require(
            nftContract.isApprovedForAll(msg.sender, address(this)) ||
                nftContract.getApproved(tokenId) == address(this),
            "Marketplace not approved"
        );

        listings[tokenId] = Listing({
            price: price,
            seller: msg.sender,
            isListed: true
        });

        emit NFTListed(tokenId, msg.sender, price);
    }

    function updateListingPrice(uint256 tokenId, uint256 newPrice) external {
        Listing storage listing = listings[tokenId];

        require(listing.isListed, "NFT is not listed");
        require(listing.seller == msg.sender, "Only seller can update price");
        require(newPrice > 0, "Price must be greater than zero");

        uint256 oldPrice = listing.price;
        listing.price = newPrice;

        emit ListingPriceUpdated(tokenId, oldPrice, newPrice);
    }

    function buyNFT(uint256 tokenId) external {
        Listing storage listing = listings[tokenId];

        require(listing.isListed, "NFT is not listed");
        require(msg.sender != listing.seller, "Cannot buy your own NFT");

        uint256 salePrice = listing.price;
        address seller = listing.seller;

        require(nftContract.ownerOf(tokenId) == seller, "Seller no longer owns NFT");
        require(
            nftContract.isApprovedForAll(seller, address(this)) ||
                nftContract.getApproved(tokenId) == address(this),
            "Marketplace authorization revoked"
        );
        require(tokenContract.balanceOf(msg.sender) >= salePrice, "Insufficient token balance");

        uint256 feeAmount = (salePrice * feePercentage) / FEE_DENOMINATOR;
        uint256 sellerAmount = salePrice - feeAmount;

        require(tokenContract.transferFrom(msg.sender, seller, sellerAmount), "Seller payment failed");

        if (feeAmount > 0) {
            require(tokenContract.transferFrom(msg.sender, feeRecipient, feeAmount), "Fee payment failed");
        }

        nftContract.safeTransferFrom(seller, msg.sender, tokenId);

        delete listings[tokenId];

        emit NFTBought(tokenId, msg.sender, salePrice);
    }

    function cancelListing(uint256 tokenId) external {
        Listing storage listing = listings[tokenId];

        require(listing.isListed, "NFT is not listed");
        require(listing.seller == msg.sender, "Only seller can cancel");

        delete listings[tokenId];

        emit ListingCancelled(tokenId, msg.sender);
    }

    function getListing(uint256 tokenId)
        external
        view
        returns (uint256 price, address seller, bool isListed)
    {
        Listing storage listing = listings[tokenId];
        return (listing.price, listing.seller, listing.isListed);
    }

    function onERC721Received(
        address,
        address,
        uint256,
        bytes calldata
    ) external pure override returns (bytes4) {
        revert("Marketplace does not accept direct NFT transfers");
    }
}

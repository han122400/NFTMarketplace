// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MyToken
 * @dev NFT Marketplace에서 결제 수단으로 사용하는 ERC-20 토큰.
 * 추가 기능: 사용자가 실습용 토큰을 1회 받을 수 있는 faucet 기능.
 */
contract MyToken is ERC20, Ownable {
    uint256 public constant CLAIM_AMOUNT = 1000 * 10 ** 18;

    mapping(address => bool) public claimed;

    event TokensClaimed(address indexed user, uint256 amount);

    constructor(uint256 initialSupply) ERC20("Marketplace Token", "MKT") Ownable(msg.sender) {
        _mint(msg.sender, initialSupply);
    }

    function claimTokens() external {
        require(!claimed[msg.sender], "Already claimed");

        claimed[msg.sender] = true;
        _mint(msg.sender, CLAIM_AMOUNT);

        emit TokensClaimed(msg.sender, CLAIM_AMOUNT);
    }

    function ownerMint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Zero address");
        _mint(to, amount);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./TokenBoundAccount.sol";

/// @title ERC-6551 Registry（简化版）
/// @notice 依据 (chainId, tokenContract, tokenId, salt) 确定性创建并索引 TBA
contract ERC6551Registry {
    event AccountCreated(
        address indexed account,
        uint256 indexed chainId,
        address indexed tokenContract,
        uint256 tokenId,
        bytes32 salt,
        address platform
    );

    mapping(bytes32 => address) public accounts;

    function _key(
        uint256 chainId,
        address tokenContract,
        uint256 tokenId,
        bytes32 salt
    ) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(chainId, tokenContract, tokenId, salt));
    }

    function account(
        uint256 chainId,
        address tokenContract,
        uint256 tokenId,
        bytes32 salt
    ) external view returns (address) {
        return accounts[_key(chainId, tokenContract, tokenId, salt)];
    }

    /// @notice 创建或返回已存在的 TBA
    /// @param platform 平台代理地址（可为零地址，则仅 NFT 持有人可执行）
    function createAccount(
        uint256 chainId,
        address tokenContract,
        uint256 tokenId,
        bytes32 salt,
        address platform
    ) external returns (address) {
        bytes32 key = _key(chainId, tokenContract, tokenId, salt);
        address existing = accounts[key];
        if (existing != address(0)) {
            return existing;
        }
        TokenBoundAccount acc = new TokenBoundAccount(chainId, tokenContract, tokenId, platform);
        accounts[key] = address(acc);
        emit AccountCreated(address(acc), chainId, tokenContract, tokenId, salt, platform);
        return address(acc);
    }
}
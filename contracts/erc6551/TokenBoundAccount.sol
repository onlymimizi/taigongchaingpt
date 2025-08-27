// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";

/// @title TokenBoundAccount (ERC-6551 风格最小实现)
/// @notice 与某个链上 NFT 绑定的账户。允许 NFT 当前持有人或平台地址代理执行外部调用。
contract TokenBoundAccount {
    uint256 public immutable chainId;
    address public immutable tokenContract;
    uint256 public immutable tokenId;
    address public immutable platform; // 平台代理地址（托管钱包/运营方）

    event Executed(address indexed caller, address indexed target, uint256 value, bytes data, bytes result);

    constructor(uint256 _chainId, address _tokenContract, uint256 _tokenId, address _platform) payable {
        chainId = _chainId;
        tokenContract = _tokenContract;
        tokenId = _tokenId;
        platform = _platform;
    }

    function owner() public view returns (address) {
        return IERC721(tokenContract).ownerOf(tokenId);
    }

    modifier onlyAuthorized() {
        // 允许：当前 NFT 持有人 或 平台代理地址
        require(msg.sender == owner() || msg.sender == platform, "TBA: not authorized");
        _;
    }

    /// @notice 由授权调用者执行对外调用（转账/交互）
    function execute(address target, uint256 value, bytes calldata data) external payable onlyAuthorized returns (bytes memory) {
        (bool ok, bytes memory res) = target.call{value: value}(data);
        require(ok, "TBA: exec failed");
        emit Executed(msg.sender, target, value, data, res);
        return res;
    }

    receive() external payable {}
    fallback() external payable {}
}
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";

error NonTransferable();

/// @title 太公链科 - Soulbound 证书 NFT（不可转让）
/// @notice 每个地址仅能铸造一枚；支持绑定 TBA 地址；支持存储实名哈希（如身份证脱敏哈希）
contract SoulboundCertificate is ERC721URIStorage, AccessControl {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    // 可选：实名/证书哈希（例如 HIC/图片哈希等脱敏值）
    mapping(uint256 => bytes32) public kycHashOf;
    // 可选：ERC-6551 TBA 账户绑定（链上积分可打到 TBA）
    mapping(uint256 => address) public tbaOf;
    // 地址 => 持有的 SBT tokenId（便于查询）
    mapping(address => uint256) private _sbtOf;

    uint256 private _nextId;

    event CertificateMinted(address indexed to, uint256 indexed tokenId, string uri, bytes32 kycHash);
    event CertificateBurned(uint256 indexed tokenId);
    event TBASet(uint256 indexed tokenId, address indexed tba);

    constructor(address admin) ERC721("Taigong Soulbound", "TSBT") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ISSUER_ROLE, admin);
        _nextId = 1;
    }

    /// @notice 铸造 SBT（不可转让），每地址仅限 1 枚
    function mint(address to, string calldata uri, bytes32 kycHash) external onlyRole(ISSUER_ROLE) returns (uint256) {
        require(balanceOf(to) == 0, "TSBT: address already has SBT");
        uint256 tokenId = _nextId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        kycHashOf[tokenId] = kycHash;
        _sbtOf[to] = tokenId;
        emit CertificateMinted(to, tokenId, uri, kycHash);
        return tokenId;
    }

    /// @notice 绑定/更新 ERC-6551 TBA 账户地址（由管理员执行）
    function setTBA(uint256 tokenId, address tba) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_ownerOf(tokenId) != address(0), "TSBT: invalid tokenId");
        tbaOf[tokenId] = tba;
        emit TBASet(tokenId, tba);
    }

    /// @notice 查询地址持有的 SBT tokenId（无则返回 0）
    function tokenIdOf(address account) external view returns (uint256) {
        uint256 tid = _sbtOf[account];
        if (tid != 0 && _ownerOf(tid) == account) {
            return tid;
        }
        return 0;
    }

    /// @notice 销毁 SBT（持有人或管理员）
    function burn(uint256 tokenId) external {
        address owner = ownerOf(tokenId);
        require(msg.sender == owner || hasRole(DEFAULT_ADMIN_ROLE, msg.sender), "TSBT: not authorized");
        _burn(tokenId);
        if (_sbtOf[owner] == tokenId) {
            delete _sbtOf[owner];
        }
        delete kycHashOf[tokenId];
        delete tbaOf[tokenId];
        emit CertificateBurned(tokenId);
    }

    /// @dev 阻止转让：仅允许铸造(from=0)与销毁(to=0)
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert NonTransferable();
        }
        return super._update(to, tokenId, auth);
    }

    function _burn(uint256 tokenId) internal override(ERC721, ERC721URIStorage) {
        super._burn(tokenId);
    }

    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(AccessControl, ERC721) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}

/// @title 上链凭证注册表
/// @notice 存储 IPFS CID 与内容哈希，关联 SBT；支持校验
contract ProofRegistry is AccessControl {
    struct Proof {
        address submitter;
        uint256 sbtId;
        string cid;          // IPFS CID
        bytes32 contentHash; // 原图/数据哈希（如 HIC/Keccak256）
        uint64 timestamp;
    }

    IERC721 public immutable sbt;
    mapping(bytes32 => Proof) public proofs;
    mapping(bytes32 => bool) public exists;

    event ProofSubmitted(bytes32 indexed proofId, uint256 indexed sbtId, string cid, bytes32 contentHash, address indexed submitter);

    constructor(address _sbt, address admin) {
        sbt = IERC721(_sbt);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice 提交凭证（需要 SBT 持有人发起）
    function submitProof(uint256 sbtId, string calldata cid, bytes32 contentHash) external returns (bytes32) {
        require(sbt.ownerOf(sbtId) == msg.sender, "Proof: not SBT owner");
        bytes32 proofId = keccak256(abi.encodePacked(sbtId, cid, contentHash, msg.sender, block.timestamp));
        require(!exists[proofId], "Proof: duplicate");
        proofs[proofId] = Proof({
            submitter: msg.sender,
            sbtId: sbtId,
            cid: cid,
            contentHash: contentHash,
            timestamp: uint64(block.timestamp)
        });
        exists[proofId] = true;
        emit ProofSubmitted(proofId, sbtId, cid, contentHash, msg.sender);
        return proofId;
    }

    /// @notice 校验某个 proofId 与给定字段是否匹配
    function verify(bytes32 proofId, uint256 sbtId, string calldata cid, bytes32 contentHash, address submitter) external view returns (bool) {
        if (!exists[proofId]) return false;
        Proof storage p = proofs[proofId];
        return p.sbtId == sbtId
            && keccak256(bytes(p.cid)) == keccak256(bytes(cid))
            && p.contentHash == contentHash
            && p.submitter == submitter;
    }
}

/// @title 链上积分（不可转让）
/// @notice 通过 MINTER_ROLE 发放，禁止地址间转账；可配合 TBA（将积分铸到 TBA 地址）
contract FishingPoints is ERC20, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    constructor(address admin) ERC20("Taigong Points", "TGP") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
    }

    /// @dev 禁止地址间转账，只允许 mint/burn
    function _update(address from, address to, uint256 value) internal override {
        if (from != address(0) && to != address(0)) {
            revert NonTransferable();
        }
        super._update(from, to, value);
    }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external onlyRole(MINTER_ROLE) {
        _burn(from, amount);
    }
}
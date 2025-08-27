# TaigongChain 最小可用代码项目

本项目包含三份核心合约与 Hardhat 工程：
- SoulboundCertificate：不可转让的证书 SBT（实名/赛事/证书绑定，支持可选 TBA 地址记录）
- ProofRegistry：上链凭证注册（IPFS CID + 内容哈希），仅 SBT 持有人可提交
- FishingPoints：不可转让的链上积分（仅 MINTER 可 mint/burn）

## 1. 环境要求
- Node.js >= 18
- npm 或 pnpm（示例用 npm）
- 可选：Alchemy 账户（或自行更换 RPC）

## 2. 安装依赖
```bash
npm install
```

## 3. 配置环境变量
复制 .env.example 到 .env，并填写密钥与地址：
```bash
cp .env.example .env
# Windows PowerShell:
# copy .env.example .env
```

需要配置的关键项：
- PRIVATE_KEY：部署/执行交易的私钥（测试网）
- ALCHEMY_API_KEY：RPC 连接 Key
- ETHERSCAN_API_KEY / POLYGONSCAN_API_KEY：用于合约校验（可选）
- 合约地址：CONTRACT_SBT / CONTRACT_PROOF / CONTRACT_POINTS（部署后填入）
- 交互参数：如 TO_ADDRESS、TOKEN_URI、KYC_HEX 等

## 4. 编译与测试
```bash
npx hardhat compile
npx hardhat test
```

## 5. 部署
Sepolia:
```bash
npx hardhat run scripts/deploy.ts --network sepolia
```
Polygon Amoy:
```bash
npx hardhat run scripts/deploy.ts --network polygonAmoy
```
部署脚本会在控制台打印三份合约地址，请拷贝到 .env 中对应的 CONTRACT_* 变量。

## 6. 合约校验（可选）
```bash
# 根据控制台输出的地址传入
npx hardhat verify --network sepolia 0xYourSBTAddress "0xAdminAddress"
npx hardhat verify --network sepolia 0xYourProofAddress "0xYourSBTAddress" "0xAdminAddress"
npx hardhat verify --network sepolia 0xYourPointsAddress "0xAdminAddress"
```

## 7. 交互脚本
先确保 .env 中已填入合约地址和参数。

- 铸造 SBT（由具备 ISSUER_ROLE 的账号调用，部署者默认有权限）
```bash
npx hardhat run scripts/mintSBT.ts --network sepolia
```

- 提交凭证（将在下一步提供 submitProof.ts 脚本）
```bash
npx hardhat run scripts/submitProof.ts --network sepolia
```

- 发放积分（将在下一步提供 mintPoints.ts 脚本）
```bash
npx hardhat run scripts/mintPoints.ts --network sepolia
```

## 8. 计算哈希参考
使用 Node 计算 keccak256（与合约 contentHash 对应）：
```js
import { keccak256 } from "ethers";
import { readFileSync } from "fs";

const bytes = readFileSync("your_file.bin"); // 原始字节，不要做额外编码
const hash = keccak256(bytes);
console.log(hash);
```

## 9. 注意事项
- SBT 与积分均为不可转让，若出现转账尝试会直接 revert。
- ProofRegistry 的 submitProof 只能由 SBT 持有人发起。
- ERC-6551（TBA）未在此最小版本中直接部署，仅在 SBT 中预留绑定地址字段，可后续接入。
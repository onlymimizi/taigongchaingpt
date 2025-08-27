import { ethers } from "hardhat";
import "dotenv/config";

async function main() {
  const sbtAddr = process.env.CONTRACT_SBT;
  const registryAddr = process.env.CONTRACT_ERC6551_REGISTRY;
  if (!sbtAddr) throw new Error("Missing CONTRACT_SBT in .env");
  if (!registryAddr) throw new Error("Missing CONTRACT_ERC6551_REGISTRY in .env");

  const tokenIdArg = process.env.TBA_TOKEN_ID || process.argv[2];
  if (!tokenIdArg) throw new Error("Usage: TBA_TOKEN_ID=<id> npx hardhat run scripts/bindTBA.ts --network <net>");
  const tokenId = BigInt(tokenIdArg);

  const salt = process.env.TBA_SALT && process.env.TBA_SALT.startsWith("0x") && process.env.TBA_SALT.length === 66
    ? process.env.TBA_SALT
    : "0x" + "00".repeat(32);

  const [admin] = await ethers.getSigners();
  console.log("Admin:", admin.address);
  console.log("SBT:", sbtAddr, "Registry:", registryAddr, "tokenId:", tokenId.toString(), "salt:", salt);

  // Minimal ABIs inline to avoid importing server files
  const REG_ABI = [
    "function createAccount(uint256 chainId, address tokenContract, uint256 tokenId, bytes32 salt, address platform) returns (address)",
    "function account(uint256 chainId, address tokenContract, uint256 tokenId, bytes32 salt) view returns (address)"
  ];
  const SBT_ABI = [
    "function setTBA(uint256 tokenId, address tba) external",
    "function tbaOf(uint256 tokenId) view returns (address)"
  ];

  const provider = ethers.provider;
  const net = await provider.getNetwork();
  const chainId = Number(net.chainId);

  const registry = new ethers.Contract(registryAddr, REG_ABI, admin);
  const sbt = new ethers.Contract(sbtAddr, SBT_ABI, admin);

  // if already has tba, skip create
  const existing = await sbt.tbaOf(tokenId);
  if (existing && existing !== ethers.ZeroAddress) {
    console.log("SBT already bound TBA:", existing);
    return;
  }

  // compute/create account
  const tokenContract = sbtAddr;
  let account = await registry.account(chainId, tokenContract, tokenId, salt);
  if (!account || account === ethers.ZeroAddress) {
    const tx = await registry.createAccount(chainId, tokenContract, tokenId, salt, admin.address);
    await tx.wait();
    account = await registry.account(chainId, tokenContract, tokenId, salt);
  }
  console.log("TBA account:", account);

  const setTx = await sbt.setTBA(tokenId, account);
  await setTx.wait();
  console.log("Bound SBT to TBA:", account);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
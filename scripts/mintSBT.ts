import { ethers } from "hardhat";
import "dotenv/config";

async function main() {
  const sbtAddr = process.env.CONTRACT_SBT;
  if (!sbtAddr) throw new Error("Missing CONTRACT_SBT in .env");

  const to = process.env.TO_ADDRESS;
  if (!to) throw new Error("Missing TO_ADDRESS in .env");

  const tokenUri = process.env.TOKEN_URI || "ipfs://placeholder";
  // 允许使用自定义 32 字节哈希；默认用 keccak256('default-kyc')
  const kyc = process.env.KYC_HEX && process.env.KYC_HEX.startsWith("0x")
    ? process.env.KYC_HEX
    : ethers.id("default-kyc");

  const [signer] = await ethers.getSigners();
  console.log("Signer:", signer.address);

  const sbt = await ethers.getContractAt("SoulboundCertificate", sbtAddr);
  console.log("Minting SBT to:", to, "uri:", tokenUri, "kyc:", kyc);

  const tx = await sbt.mint(to, tokenUri, kyc as `0x${string}`);
  const receipt = await tx.wait();
  console.log("Tx Hash:", receipt?.hash);

  const tokenId = await sbt.tokenIdOf(to);
  console.log("SBT tokenId:", tokenId.toString());
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
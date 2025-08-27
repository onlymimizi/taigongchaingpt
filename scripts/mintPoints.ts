import { ethers } from "hardhat";
import "dotenv/config";

async function main() {
  const pointsAddr = process.env.CONTRACT_POINTS;
  if (!pointsAddr) throw new Error("Missing CONTRACT_POINTS in .env");

  const to = process.env.POINTS_TO;
  if (!to) throw new Error("Missing POINTS_TO in .env");

  const amountStr = process.env.AMOUNT || "0";
  const amount = BigInt(amountStr);

  const [signer] = await ethers.getSigners();
  console.log("Signer (must have MINTER_ROLE):", signer.address);
  console.log("Mint points:", { to, amount: amount.toString() });

  const points = await ethers.getContractAt("FishingPoints", pointsAddr);
  const tx = await points.mint(to, amount);
  const receipt = await tx.wait();
  console.log("Tx Hash:", receipt?.hash);

  const bal = await points.balanceOf(to);
  console.log("New balance:", bal.toString());
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
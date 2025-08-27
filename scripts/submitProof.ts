import { ethers } from "hardhat";
import "dotenv/config";

async function main() {
  const proofAddr = process.env.CONTRACT_PROOF;
  if (!proofAddr) throw new Error("Missing CONTRACT_PROOF in .env");

  const sbtIdStr = process.env.SBT_ID;
  if (!sbtIdStr) throw new Error("Missing SBT_ID in .env");
  const sbtId = BigInt(sbtIdStr);

  const cid = process.env.CID || "ipfs://placeholder-cid";
  const contentHashEnv = process.env.CONTENT_HASH;
  const contentHash =
    contentHashEnv && contentHashEnv.startsWith("0x") && contentHashEnv.length === 66
      ? contentHashEnv
      : (ethers.id("default-content") as `0x${string}`);

  const [signer] = await ethers.getSigners();
  console.log("Signer:", signer.address);
  console.log("Submitting proof:", { sbtId: sbtId.toString(), cid, contentHash });

  const proof = await ethers.getContractAt("ProofRegistry", proofAddr);
  const tx = await proof.submitProof(sbtId, cid, contentHash);
  const receipt = await tx.wait();
  console.log("Tx Hash:", receipt?.hash);

  // 尝试解析 ProofSubmitted 事件，打印 proofId
  try {
    const iface = (proof as any).interface;
    for (const log of receipt!.logs) {
      try {
        const parsed = iface.parseLog(log as any);
        if (parsed?.name === "ProofSubmitted") {
          const { proofId, sbtId, cid, contentHash, submitter } = parsed.args;
          console.log("ProofSubmitted:", {
            proofId,
            sbtId: sbtId.toString(),
            cid,
            contentHash,
            submitter
          });
        }
      } catch {}
    }
  } catch (e) {
    console.warn("Event parse failed (non-critical):", (e as Error).message);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
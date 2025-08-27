import { ethers } from "hardhat";
import { expect } from "chai";

describe("TaigongChain core", function () {
  it("SBT: only one per address and non-transferable", async () => {
    const [admin, user] = await ethers.getSigners();

    const SBT = await ethers.getContractFactory("SoulboundCertificate");
    const sbt = await SBT.deploy(admin.address);
    await sbt.waitForDeployment();

    // admin grants itself ISSUER_ROLE in constructor; mint to user
    const tx1 = await sbt.mint(user.address, "ipfs://sample-metadata", ethers.id("kycHashExample"));
    await tx1.wait();

    // cannot mint second SBT to same address
    await expect(
      sbt.mint(user.address, "ipfs://sample-metadata-2", ethers.id("anotherHash"))
    ).to.be.revertedWith("TSBT: address already has SBT");

    const tokenId = await sbt.tokenIdOf(user.address);
    expect(tokenId).to.not.equal(0n);

    // Non-transferable: transfer should revert with custom error NonTransferable()
    await expect(
      sbt.connect(user).transferFrom(user.address, admin.address, tokenId)
    ).to.be.reverted; // Hardhat doesn't decode custom error by default; revert is enough
  });

  it("ProofRegistry: only SBT owner can submit and verify works", async () => {
    const [admin, user, other] = await ethers.getSigners();

    const SBT = await ethers.getContractFactory("SoulboundCertificate");
    const sbt = await SBT.deploy(admin.address);
    await sbt.waitForDeployment();

    const PR = await ethers.getContractFactory("ProofRegistry");
    const proof = await PR.deploy(await sbt.getAddress(), admin.address);
    await proof.waitForDeployment();

    // mint SBT to user
    const mintTx = await sbt.mint(user.address, "ipfs://meta", ethers.id("kyc"));
    await mintTx.wait();
    const tokenId = await sbt.tokenIdOf(user.address);

    const cid = "ipfs://bafyProofCid";
    const contentHash = ethers.id("rawBytesOrHicHash");

    // only SBT owner can submit
    await expect(
      proof.connect(other).submitProof(tokenId, cid, contentHash)
    ).to.be.revertedWith("Proof: not SBT owner");

    const submit = await proof.connect(user).submitProof(tokenId, cid, contentHash);
    const receipt = await submit.wait();
    const ev = receipt!.logs.find(l => (l as any).fragment?.name === "ProofSubmitted") as any;
    const proofId = ev?.args?.proofId as string;

    const ok = await proof.verify(proofId, tokenId, cid, contentHash, user.address);
    expect(ok).to.eq(true);
  });

  it("Points: mint/burn only, transfers revert", async () => {
    const [admin, user] = await ethers.getSigners();
    const Points = await ethers.getContractFactory("FishingPoints");
    const points = await Points.deploy(admin.address);
    await points.waitForDeployment();

    // mint by MINTER (admin)
    await points.mint(user.address, 100);
    expect(await points.balanceOf(user.address)).to.eq(100);

    // transfer should revert
    await expect(points.connect(user).transfer(admin.address, 10)).to.be.reverted;

    // burn by MINTER (admin)
    await points.burn(user.address, 60);
    expect(await points.balanceOf(user.address)).to.eq(40);
  });
});
import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);

  // Deploy SoulboundCertificate
  const SoulboundCertificate = await ethers.getContractFactory("SoulboundCertificate");
  const sbt = await SoulboundCertificate.deploy(deployer.address);
  await sbt.waitForDeployment();
  const sbtAddress = await sbt.getAddress();
  console.log("SoulboundCertificate deployed at:", sbtAddress);

  // Deploy ProofRegistry
  const ProofRegistry = await ethers.getContractFactory("ProofRegistry");
  const proof = await ProofRegistry.deploy(sbtAddress, deployer.address);
  await proof.waitForDeployment();
  const proofAddress = await proof.getAddress();
  console.log("ProofRegistry deployed at:", proofAddress);

  // Deploy FishingPoints
  const FishingPoints = await ethers.getContractFactory("FishingPoints");
  const points = await FishingPoints.deploy(deployer.address);
  await points.waitForDeployment();
  const pointsAddress = await points.getAddress();
  console.log("FishingPoints deployed at:", pointsAddress);

  // Roles are already granted to admin in constructors.
  // Optional: You can grant additional MINTER_ROLE/ISSUER_ROLE to other addresses here.

  console.log("Deployment complete.");
  console.log(JSON.stringify({
    network: (await ethers.provider.getNetwork()).name,
    deployer: deployer.address,
    contracts: {
      SoulboundCertificate: sbtAddress,
      ProofRegistry: proofAddress,
      FishingPoints: pointsAddress
    }
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
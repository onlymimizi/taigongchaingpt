import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const Registry = await ethers.getContractFactory("ERC6551Registry");
  const registry = await Registry.deploy();
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  console.log("ERC6551Registry deployed at:", registryAddress);

  console.log(JSON.stringify({
    network: (await ethers.provider.getNetwork()).name,
    deployer: deployer.address,
    ERC6551Registry: registryAddress
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying WheatTraceability contract...");

  const WheatTraceability = await hre.ethers.getContractFactory("WheatTraceability");
  const contract = await WheatTraceability.deploy();

  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("Contract deployed to:", address);

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployed by (Root):", deployer.address);

  try {
    const tx = await contract.setHospitalAdmin(deployer.address);
    await tx.wait();
    console.log("Deployer set as the initial regulator/admin.");
  } catch (e) {
    console.log("(setHospitalAdmin skipped)", e.message);
  }

  const outPath = path.join(__dirname, "..", "deployed-address.txt");
  fs.writeFileSync(outPath, address, "utf8");
  console.log("\nAddress saved to contracts/deployed-address.txt");
  console.log("Frontend: set VITE_CONTRACT_ADDRESS=" + address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

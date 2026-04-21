const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying MedicalRecord contract...");

  const MedicalRecord = await hre.ethers.getContractFactory("MedicalRecord");
  const medicalRecord = await MedicalRecord.deploy();

  await medicalRecord.waitForDeployment();

  const address = await medicalRecord.getAddress();
  console.log("MedicalRecord deployed to:", address);

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployed by (Root):", deployer.address);

  try {
    const tx = await medicalRecord.setHospitalAdmin(deployer.address);
    await tx.wait();
    console.log("Deployer set as HospitalAdmin.");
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

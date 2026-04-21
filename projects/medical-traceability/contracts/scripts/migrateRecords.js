const hre = require("hardhat");
const { ethers } = hre;

const OLD_CONTRACT_ADDRESS =
  process.env.OLD_CONTRACT_ADDRESS || "0x52Ea2b3C6b0d9a01F662A3ab67C7D4457B51424a";
const NEW_CONTRACT_ADDRESS =
  process.env.NEW_CONTRACT_ADDRESS || "0x6AF6C4fCAd03b18979d60F41e4fFdC88c29C2c2b";
const TARGET_PATIENT =
  process.env.TARGET_PATIENT || "0xdfA3d155c24aa058a0e5ae2cAf7C25735C865D34";

async function main() {
  const [signer] = await ethers.getSigners();
  console.log("Migration signer:", signer.address);
  console.log("Old contract:", OLD_CONTRACT_ADDRESS);
  console.log("New contract:", NEW_CONTRACT_ADDRESS);
  console.log("Target patient:", TARGET_PATIENT);

  const oldContract = await ethers.getContractAt("MedicalRecord", OLD_CONTRACT_ADDRESS);
  const newContract = await ethers.getContractAt("MedicalRecord", NEW_CONTRACT_ADDRESS);

  const oldIds = await oldContract.getPatientRecords(TARGET_PATIENT);
  const newIds = await newContract.getPatientRecords(TARGET_PATIENT);

  console.log("Old record IDs:", oldIds.map((v) => v.toString()));
  console.log("New record IDs before migration:", newIds.map((v) => v.toString()));

  if (oldIds.length === 0) {
    console.log("No records found on old contract, nothing to migrate.");
    return;
  }

  const isPatientRegistered = await newContract.registeredPatients(TARGET_PATIENT);
  if (!isPatientRegistered) {
    throw new Error(`Patient ${TARGET_PATIENT} is not registered on new contract`);
  }

  let isSignerDoctor = await newContract.registeredDoctors(signer.address);
  if (!isSignerDoctor) {
    console.log("Signer is not a registered doctor on new contract, registering now...");
    const tx = await newContract.registerDoctor();
    await tx.wait();
    isSignerDoctor = true;
    console.log("Signer registered as doctor for migration.");
  }

  const existingByFingerprint = new Set();
  for (const id of newIds) {
    const record = await newContract.getRecord(id);
    existingByFingerprint.add(`${record.ipfsCid}|${record.dataHash.toLowerCase()}`);
  }

  const migrationResults = [];
  for (const id of oldIds) {
    const record = await oldContract.getRecord(id);
    const fingerprint = `${record.ipfsCid}|${record.dataHash.toLowerCase()}`;

    if (existingByFingerprint.has(fingerprint)) {
      console.log(`Skipping old record ${id} because matching data already exists on new contract.`);
      migrationResults.push({
        oldRecordId: id.toString(),
        newRecordId: null,
        status: "skipped",
        ipfsCid: record.ipfsCid,
        dataHash: record.dataHash,
      });
      continue;
    }

    console.log(`Migrating old record ${id} -> new contract`);
    console.log(
      "  Note: uploader on new contract will be the migration signer, not the original uploader."
    );

    const tx = await newContract.addRecord(
      TARGET_PATIENT,
      record.ipfsCid,
      record.dataHash,
      0
    );
    const receipt = await tx.wait();

    const parsedLog = receipt.logs
      .map((log) => {
        try {
          return newContract.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((event) => event && event.name === "RecordAdded");

    const newRecordId = parsedLog ? parsedLog.args.recordId.toString() : "unknown";
    existingByFingerprint.add(fingerprint);

    migrationResults.push({
      oldRecordId: id.toString(),
      newRecordId,
      status: "migrated",
      txHash: receipt.hash,
      ipfsCid: record.ipfsCid,
      dataHash: record.dataHash,
      originalUploader: record.uploader,
      migratedUploader: signer.address,
    });
  }

  const finalIds = await newContract.getPatientRecords(TARGET_PATIENT);
  console.log("New record IDs after migration:", finalIds.map((v) => v.toString()));
  console.log("Migration summary:");
  console.log(JSON.stringify(migrationResults, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

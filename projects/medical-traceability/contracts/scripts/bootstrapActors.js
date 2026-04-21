const hre = require("hardhat");
const { ethers } = hre;

const CONTRACT_ADDRESS =
  process.env.CONTRACT_ADDRESS || process.env.NEW_CONTRACT_ADDRESS;
const DOCTOR_ADDRESS =
  process.env.DOCTOR_ADDRESS || "0xb18E3b26d7164bf818E82Ff46b759dD3846840D1";
const DOCTOR_NAME = process.env.DOCTOR_NAME || "蔡医生";
const DOCTOR_DEPARTMENT = process.env.DOCTOR_DEPARTMENT || "全科";
const PATIENT_ADDRESS =
  process.env.PATIENT_ADDRESS || "0xdfA3d155c24aa058a0e5ae2cAf7C25735C865D34";

async function main() {
  if (!CONTRACT_ADDRESS) {
    throw new Error("Missing CONTRACT_ADDRESS or NEW_CONTRACT_ADDRESS");
  }

  const [adminSigner] = await ethers.getSigners();
  const contract = await ethers.getContractAt("MedicalRecord", CONTRACT_ADDRESS);

  console.log("Bootstrap contract:", CONTRACT_ADDRESS);
  console.log("Admin signer:", adminSigner.address);

  const doctorInfo = await contract.doctorInfo(DOCTOR_ADDRESS);
  const isDoctorRegistered = await contract.registeredDoctors(DOCTOR_ADDRESS);
  if (!isDoctorRegistered) {
    console.log("Adding doctor via HospitalAdmin...");
    const tx = await contract.addDoctor(DOCTOR_ADDRESS, DOCTOR_NAME, DOCTOR_DEPARTMENT);
    await tx.wait();
    console.log("Doctor added:", DOCTOR_ADDRESS);
  } else {
    console.log("Doctor already registered:", DOCTOR_ADDRESS);
    console.log(
      "Existing doctor info:",
      JSON.stringify({
        name: doctorInfo.name,
        department: doctorInfo.department,
        isActive: doctorInfo.isActive,
        addedAt: doctorInfo.addedAt.toString(),
      })
    );
  }

  const patientRegistered = await contract.registeredPatients(PATIENT_ADDRESS);
  if (!patientRegistered) {
    throw new Error(
      `Patient ${PATIENT_ADDRESS} is not registered yet. Run registerPatient with the patient signer first.`
    );
  }

  console.log("Patient already registered:", PATIENT_ADDRESS);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

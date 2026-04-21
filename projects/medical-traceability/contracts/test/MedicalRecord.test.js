const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MedicalRecord", function () {
  let medicalRecord;
  let owner, doctor, patient, otherDoctor;

  beforeEach(async function () {
    [owner, doctor, patient, otherDoctor] = await ethers.getSigners();

    const MedicalRecord = await ethers.getContractFactory("MedicalRecord");
    medicalRecord = await MedicalRecord.deploy();
    await medicalRecord.waitForDeployment();
  });

  describe("Registration", function () {
    it("Should not allow doctor self-registration", async function () {
      await expect(
        medicalRecord.connect(doctor).registerDoctor()
      ).to.be.revertedWith("Doctor self-registration disabled");
    });

    it("Should register a patient", async function () {
      await medicalRecord.connect(patient).registerPatient();
      expect(await medicalRecord.registeredPatients(patient.address)).to.be.true;
    });

    it("Should allow hospital admin to add a doctor", async function () {
      await medicalRecord.connect(owner).setHospitalAdmin(owner.address);
      await medicalRecord.connect(owner).addDoctor(doctor.address, "Dr. Cai", "General");
      expect(await medicalRecord.registeredDoctors(doctor.address)).to.be.true;

      const info = await medicalRecord.doctorInfo(doctor.address);
      expect(info.name).to.equal("Dr. Cai");
      expect(info.department).to.equal("General");
      expect(info.isActive).to.be.true;
    });
  });

  describe("Record Management", function () {
    beforeEach(async function () {
      await medicalRecord.connect(owner).setHospitalAdmin(owner.address);
      await medicalRecord.connect(owner).addDoctor(doctor.address, "Dr. Cai", "General");
      await medicalRecord.connect(patient).registerPatient();
    });

    it("Should add a new record", async function () {
      const ipfsCid = "QmTest123";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test data"));

      await expect(
        medicalRecord.connect(doctor).addRecord(patient.address, ipfsCid, dataHash, 0)
      )
        .to.emit(medicalRecord, "RecordAdded")
        .withArgs(1, patient.address, doctor.address, ipfsCid, await ethers.provider.getBlock('latest').then(b => b.timestamp + 1));

      const record = await medicalRecord.getRecord(1);
      expect(record.patient).to.equal(patient.address);
      expect(record.uploader).to.equal(doctor.address);
      expect(record.ipfsCid).to.equal(ipfsCid);
      expect(record.isValid).to.be.true;
    });

    it("Should not allow non-doctor to add record", async function () {
      const ipfsCid = "QmTest123";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test data"));

      await expect(
        medicalRecord.connect(patient).addRecord(patient.address, ipfsCid, dataHash, 0)
      ).to.be.revertedWith("Not a registered doctor");
    });

    it("Should create versioned records", async function () {
      const ipfsCid1 = "QmTest123";
      const ipfsCid2 = "QmTest456";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test data"));

      await medicalRecord.connect(doctor).addRecord(patient.address, ipfsCid1, dataHash, 0);
      await medicalRecord.connect(doctor).addRecord(patient.address, ipfsCid2, dataHash, 1);

      const record1 = await medicalRecord.getRecord(1);
      const record2 = await medicalRecord.getRecord(2);

      expect(record1.isValid).to.be.false;
      expect(record2.isValid).to.be.true;
      expect(record2.parentId).to.equal(1);
    });
  });

  describe("Access Control", function () {
    beforeEach(async function () {
      await medicalRecord.connect(owner).setHospitalAdmin(owner.address);
      await medicalRecord.connect(owner).addDoctor(doctor.address, "Dr. Cai", "General");
      await medicalRecord.connect(owner).addDoctor(otherDoctor.address, "Dr. Lin", "Surgery");
      await medicalRecord.connect(patient).registerPatient();

      const ipfsCid = "QmTest123";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test data"));
      await medicalRecord.connect(doctor).addRecord(patient.address, ipfsCid, dataHash, 0);
    });

    it("Should request access", async function () {
      await expect(medicalRecord.connect(otherDoctor).requestAccess(1))
        .to.emit(medicalRecord, "AccessRequested");
    });

    it("Should grant access", async function () {
      const duration = 3600; // 1 hour
      const purpose = ethers.keccak256(ethers.toUtf8Bytes("consultation"));

      await expect(
        medicalRecord.connect(patient).grantAccess(otherDoctor.address, 1, duration, purpose)
      )
        .to.emit(medicalRecord, "AccessGranted")
        .withArgs(1, patient.address, otherDoctor.address, await ethers.provider.getBlock('latest').then(b => b.timestamp + 1 + duration));

      const permission = await medicalRecord.getPermission(patient.address, otherDoctor.address, 1);
      expect(permission.isAllowed).to.be.true;
    });

    it("Should revoke access", async function () {
      const duration = 3600;
      const purpose = ethers.keccak256(ethers.toUtf8Bytes("consultation"));

      await medicalRecord.connect(patient).grantAccess(otherDoctor.address, 1, duration, purpose);
      
      await expect(
        medicalRecord.connect(patient).revokeAccess(otherDoctor.address, 1)
      )
        .to.emit(medicalRecord, "AccessRevoked")
        .withArgs(1, patient.address, otherDoctor.address);

      const permission = await medicalRecord.getPermission(patient.address, otherDoctor.address, 1);
      expect(permission.isAllowed).to.be.false;
    });

    it("Should check access and return CID", async function () {
      const duration = 3600;
      const purpose = ethers.keccak256(ethers.toUtf8Bytes("consultation"));

      await medicalRecord.connect(patient).grantAccess(otherDoctor.address, 1, duration, purpose);

      const [hasAccess, cid] = await medicalRecord.connect(otherDoctor).checkAccess(patient.address, 1);
      expect(hasAccess).to.be.true;
      expect(cid).to.equal("QmTest123");
    });

    it("Should deny access without permission", async function () {
      const [hasAccess, cid] = await medicalRecord.connect(otherDoctor).checkAccess(patient.address, 1);
      expect(hasAccess).to.be.false;
      expect(cid).to.equal("");
    });
  });

  describe("Patient Records", function () {
    beforeEach(async function () {
      await medicalRecord.connect(owner).setHospitalAdmin(owner.address);
      await medicalRecord.connect(owner).addDoctor(doctor.address, "Dr. Cai", "General");
      await medicalRecord.connect(patient).registerPatient();
    });

    it("Should get all patient records", async function () {
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("test data"));
      
      await medicalRecord.connect(doctor).addRecord(patient.address, "QmTest1", dataHash, 0);
      await medicalRecord.connect(doctor).addRecord(patient.address, "QmTest2", dataHash, 0);
      await medicalRecord.connect(doctor).addRecord(patient.address, "QmTest3", dataHash, 0);

      const records = await medicalRecord.getPatientRecords(patient.address);
      expect(records.length).to.equal(3);
      expect(records[0]).to.equal(1);
      expect(records[1]).to.equal(2);
      expect(records[2]).to.equal(3);
    });
  });
});

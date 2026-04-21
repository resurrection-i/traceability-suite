const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("WheatTraceability", function () {
  let traceability;
  let owner, processor, grower, otherProcessor;

  beforeEach(async function () {
    [owner, processor, grower, otherProcessor] = await ethers.getSigners();

    const WheatTraceability = await ethers.getContractFactory("WheatTraceability");
    traceability = await WheatTraceability.deploy();
    await traceability.waitForDeployment();
  });

  describe("Registration", function () {
    it("Should register a processor", async function () {
      await traceability.connect(processor).registerDoctor();
      expect(await traceability.registeredDoctors(processor.address)).to.be.true;
    });

    it("Should register a grower", async function () {
      await traceability.connect(grower).registerPatient();
      expect(await traceability.registeredPatients(grower.address)).to.be.true;
    });

    it("Should not allow duplicate processor registration", async function () {
      await traceability.connect(processor).registerDoctor();
      await expect(traceability.connect(processor).registerDoctor()).to.be.revertedWith("Already registered");
    });
  });

  describe("Batch Record Management", function () {
    beforeEach(async function () {
      await traceability.connect(processor).registerDoctor();
      await traceability.connect(grower).registerPatient();
    });

    it("Should add a new wheat batch record", async function () {
      const ipfsCid = "QmWheat123";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("wheat batch data"));

      await expect(traceability.connect(processor).addRecord(grower.address, ipfsCid, dataHash, 0))
        .to.emit(traceability, "RecordAdded");

      const record = await traceability.getRecord(1);
      expect(record.patient).to.equal(grower.address);
      expect(record.uploader).to.equal(processor.address);
      expect(record.ipfsCid).to.equal(ipfsCid);
      expect(record.isValid).to.be.true;
    });

    it("Should not allow non-processor to add a record", async function () {
      const ipfsCid = "QmWheat123";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("wheat batch data"));

      await expect(traceability.connect(grower).addRecord(grower.address, ipfsCid, dataHash, 0))
        .to.be.revertedWith("Not a registered doctor");
    });

    it("Should create versioned batch records", async function () {
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("wheat batch data"));

      await traceability.connect(processor).addRecord(grower.address, "QmWheat1", dataHash, 0);
      await traceability.connect(processor).addRecord(grower.address, "QmWheat2", dataHash, 1);

      const record1 = await traceability.getRecord(1);
      const record2 = await traceability.getRecord(2);

      expect(record1.isValid).to.be.false;
      expect(record2.isValid).to.be.true;
      expect(record2.parentId).to.equal(1);
    });
  });

  describe("Access Control", function () {
    beforeEach(async function () {
      await traceability.connect(processor).registerDoctor();
      await traceability.connect(grower).registerPatient();
      await traceability.connect(otherProcessor).registerDoctor();

      const ipfsCid = "QmWheat123";
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("wheat batch data"));
      await traceability.connect(processor).addRecord(grower.address, ipfsCid, dataHash, 0);
    });

    it("Should request access", async function () {
      await expect(traceability.connect(otherProcessor).requestAccess(1))
        .to.emit(traceability, "AccessRequested");
    });

    it("Should grant access", async function () {
      const duration = 3600;
      const purpose = ethers.keccak256(ethers.toUtf8Bytes("quality review"));

      await expect(traceability.connect(grower).grantAccess(otherProcessor.address, 1, duration, purpose))
        .to.emit(traceability, "AccessGranted");

      const permission = await traceability.getPermission(grower.address, otherProcessor.address, 1);
      expect(permission.isAllowed).to.be.true;
    });

    it("Should revoke access", async function () {
      const duration = 3600;
      const purpose = ethers.keccak256(ethers.toUtf8Bytes("quality review"));

      await traceability.connect(grower).grantAccess(otherProcessor.address, 1, duration, purpose);

      await expect(traceability.connect(grower).revokeAccess(otherProcessor.address, 1))
        .to.emit(traceability, "AccessRevoked")
        .withArgs(1, grower.address, otherProcessor.address);

      const permission = await traceability.getPermission(grower.address, otherProcessor.address, 1);
      expect(permission.isAllowed).to.be.false;
    });

    it("Should check access and return CID", async function () {
      const duration = 3600;
      const purpose = ethers.keccak256(ethers.toUtf8Bytes("quality review"));

      await traceability.connect(grower).grantAccess(otherProcessor.address, 1, duration, purpose);

      const [hasAccess, cid] = await traceability.connect(otherProcessor).checkAccess.staticCall(grower.address, 1);
      expect(hasAccess).to.be.true;
      expect(cid).to.equal("QmWheat123");
    });

    it("Should deny access without permission", async function () {
      const [hasAccess, cid] = await traceability.connect(otherProcessor).checkAccess.staticCall(grower.address, 1);
      expect(hasAccess).to.be.false;
      expect(cid).to.equal("");
    });
  });

  describe("Grower Records", function () {
    beforeEach(async function () {
      await traceability.connect(processor).registerDoctor();
      await traceability.connect(grower).registerPatient();
    });

    it("Should get all grower records", async function () {
      const dataHash = ethers.keccak256(ethers.toUtf8Bytes("wheat batch data"));

      await traceability.connect(processor).addRecord(grower.address, "QmWheat1", dataHash, 0);
      await traceability.connect(processor).addRecord(grower.address, "QmWheat2", dataHash, 0);
      await traceability.connect(processor).addRecord(grower.address, "QmWheat3", dataHash, 0);

      const records = await traceability.getPatientRecords(grower.address);
      expect(records.length).to.equal(3);
      expect(records[0]).to.equal(1);
      expect(records[1]).to.equal(2);
      expect(records[2]).to.equal(3);
    });
  });
});

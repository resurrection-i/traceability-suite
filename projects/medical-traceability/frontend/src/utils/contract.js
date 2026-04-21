import { ethers } from 'ethers';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '0xBfaCfB463823EBcB2De6642F823A354Cfd6392dC';
const CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 11155111);

const CONTRACT_ABI = [
  "function registerDoctor() external",
  "function registerPatient() external",
  "function addRecord(address _patient, string memory _ipfsCid, bytes32 _dataHash, uint256 _parentId) external returns (uint256)",
  "function requestAccess(uint256 _recordId) external",
  "function grantAccess(address _doctor, uint256 _recordId, uint256 _duration, bytes32 _purpose) external",
  "function grantAccessWithSignature(address _patient, address _doctor, uint256 _recordId, uint256 _duration, bytes32 _purpose, uint256 _nonce, uint256 _deadline, bytes memory _signature) external",
  "function revokeAccess(address _doctor, uint256 _recordId) external",
  "function checkAccess(address _patient, uint256 _recordId) external returns (bool, string memory)",
  "function hasAccess(address _patient, uint256 _recordId, address _doctor) external view returns (bool, string memory)",
  "function getPatientRecords(address _patient) external view returns (uint256[] memory)",
  "function getRecord(uint256 _recordId) external view returns (tuple(uint256 recordId, address patient, address uploader, string ipfsCid, bytes32 dataHash, uint256 parentId, bool isValid, uint256 timestamp))",
  "function getPermission(address _patient, address _doctor, uint256 _recordId) external view returns (tuple(bool isAllowed, uint256 expiryTime, bytes32 purpose))",
  "function registeredDoctors(address) external view returns (bool)",
  "function registeredPatients(address) external view returns (bool)",
  "function nonces(address) external view returns (uint256)",
  "function DOMAIN_SEPARATOR() external view returns (bytes32)",
  "function checkRole(address account) external view returns (uint8)",
  "function addDoctor(address doctorAddress, string memory name, string memory department) external",
  "function revokeDoctor(address doctorAddress) external",
  "function getDoctorCount() external view returns (uint256)",
  "function getDoctorAt(uint256 index) external view returns (address)",
  "function doctorInfo(address) external view returns (string memory name, string memory department, bool isActive, uint256 addedAt)",
  "event RecordAdded(uint256 indexed recordId, address indexed patient, address indexed uploader, string ipfsCid, uint256 timestamp)",
  "event AccessGranted(uint256 indexed recordId, address indexed patient, address indexed doctor, uint256 expiryTime)",
  "event AccessRevoked(uint256 indexed recordId, address indexed patient, address indexed doctor)",
  "event AccessLog(uint256 indexed recordId, address indexed patient, address indexed reader, string action, uint256 timestamp)",
  "event AccessRequested(bytes32 indexed requestId, address indexed doctor, uint256 indexed recordId, uint256 timestamp)",
  "event DoctorAdded(address indexed doctor, string name, string department, uint256 timestamp)",
  "event DoctorRevoked(address indexed doctor, uint256 timestamp)"
];

export const getContract = (signerOrProvider) => {
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signerOrProvider);
};

export const registerAsDoctor = async (signer) => {
  const contract = getContract(signer);
  const tx = await contract.registerDoctor();
  await tx.wait();
  return tx;
};

export const registerAsPatient = async (signer) => {
  const contract = getContract(signer);
  const tx = await contract.registerPatient();
  await tx.wait();
  return tx;
};

export const addMedicalRecord = async (signer, patientAddress, ipfsCid, dataHash, parentId = 0) => {
  const contract = getContract(signer);
  const tx = await contract.addRecord(patientAddress, ipfsCid, dataHash, parentId);
  const receipt = await tx.wait();
  
  const event = receipt.logs.find(log => {
    try {
      const parsed = contract.interface.parseLog(log);
      return parsed.name === 'RecordAdded';
    } catch {
      return false;
    }
  });
  
  if (event) {
    const parsed = contract.interface.parseLog(event);
    return parsed.args.recordId;
  }
  
  return null;
};

export const requestRecordAccess = async (signer, recordId) => {
  const contract = getContract(signer);
  const tx = await contract.requestAccess(recordId);
  await tx.wait();
  return tx;
};

export const grantRecordAccess = async (signer, doctorAddress, recordId, duration, purpose) => {
  const contract = getContract(signer);
  const purposeBytes32 = ethers.id(purpose);
  const tx = await contract.grantAccess(doctorAddress, recordId, duration, purposeBytes32);
  await tx.wait();
  return tx;
};

export const revokeRecordAccess = async (signer, doctorAddress, recordId) => {
  const contract = getContract(signer);
  const tx = await contract.revokeAccess(doctorAddress, recordId);
  await tx.wait();
  return tx;
};

export const checkRecordAccess = async (signer, patientAddress, recordId) => {
  const contract = getContract(signer);
  const result = await contract.checkAccess(patientAddress, recordId);
  return {
    hasAccess: result[0],
    ipfsCid: result[1]
  };
};

export const getPatientRecords = async (provider, patientAddress) => {
  const contract = getContract(provider);
  return await contract.getPatientRecords(patientAddress);
};

export const getRecordDetails = async (provider, recordId) => {
  const contract = getContract(provider);
  const record = await contract.getRecord(recordId);
  return {
    recordId: record.recordId,
    patient: record.patient,
    uploader: record.uploader,
    ipfsCid: record.ipfsCid,
    dataHash: record.dataHash,
    parentId: record.parentId,
    isValid: record.isValid,
    timestamp: record.timestamp
  };
};

export const getAccessPermission = async (provider, patientAddress, doctorAddress, recordId) => {
  const contract = getContract(provider);
  const permission = await contract.getPermission(patientAddress, doctorAddress, recordId);
  return {
    isAllowed: permission.isAllowed,
    expiryTime: permission.expiryTime,
    purpose: permission.purpose
  };
};

export const isRegisteredDoctor = async (provider, address) => {
  const contract = getContract(provider);
  return await contract.registeredDoctors(address);
};

export const isRegisteredPatient = async (provider, address) => {
  const contract = getContract(provider);
  return await contract.registeredPatients(address);
};

export const getNonce = async (provider, address) => {
  const contract = getContract(provider);
  return await contract.nonces(address);
};

export const hasAccessView = async (provider, patientAddress, recordId, doctorAddress) => {
  const contract = getContract(provider);
  const result = await contract.hasAccess(patientAddress, recordId, doctorAddress);
  return { hasAccess: result[0], ipfsCid: result[1] };
};

export const createEIP712Signature = async (signer, patientAddress, doctorAddress, recordId, duration, purpose) => {
  const nonce = await getNonce(await signer.provider, patientAddress);
  const deadline = Math.floor(Date.now() / 1000) + 3600;
  const purposeBytes32 = ethers.id(purpose);

  const domain = {
    name: 'MedicalRecord',
    version: '1',
    chainId: CHAIN_ID,
    verifyingContract: CONTRACT_ADDRESS,
  };
  const types = {
    GrantAccess: [
      { name: 'patient',  type: 'address' },
      { name: 'doctor',   type: 'address' },
      { name: 'recordId', type: 'uint256' },
      { name: 'duration', type: 'uint256' },
      { name: 'purpose',  type: 'bytes32' },
      { name: 'nonce',    type: 'uint256' },
      { name: 'deadline', type: 'uint256' },
    ],
  };
  const value = {
    patient:  patientAddress,
    doctor:   doctorAddress,
    recordId: BigInt(recordId),
    duration: BigInt(duration),
    purpose:  purposeBytes32,
    nonce:    nonce,
    deadline: BigInt(deadline),
  };

  const signature = await signer.signTypedData(domain, types, value);
  return { signature, nonce: nonce.toString(), deadline, purposeBytes32 };
};

export const getPermissionDetail = async (provider, patientAddress, doctorAddress, recordId) => {
  try {
    const contract = getContract(provider);
    const perm = await contract.getPermission(patientAddress, doctorAddress, recordId);
    return {
      isAllowed: perm.isAllowed,
      expiryTime: Number(perm.expiryTime),
      purpose: perm.purpose,
    };
  } catch {
    return { isAllowed: false, expiryTime: 0, purpose: '' };
  }
};

export const getAccessGrantedEvents = async (provider, patientAddress, fromBlock = -30000) => {
  try {
    const contract = getContract(provider);
    const filter = contract.filters.AccessGranted(null, patientAddress, null);
    const events = await contract.queryFilter(filter, fromBlock);
    return events.map(e => ({
      recordId:  Number(e.args.recordId),
      patient:   e.args.patient,
      doctor:    e.args.doctor,
      expiryTime: Number(e.args.expiryTime),
      txHash:    e.transactionHash,
      blockNumber: e.blockNumber,
      logIndex: e.index,
    }));
  } catch {
    return [];
  }
};

export const getAccessRequestEvents = async (provider, recordIds, fromBlock = -30000) => {
  try {
    const contract = getContract(provider);
    const filter = contract.filters.AccessRequested();
    const events = await contract.queryFilter(filter, fromBlock);
    const idSet = new Set(recordIds.map(Number));
    return events
      .filter(e => idSet.has(Number(e.args.recordId)))
      .map(e => ({
        requestId: e.args.requestId,
        doctor:    e.args.doctor,
        recordId:  Number(e.args.recordId),
        timestamp: Number(e.args.timestamp),
        txHash:    e.transactionHash,
        blockNumber: e.blockNumber,
        logIndex: e.index,
      }));
  } catch {
    return [];
  }
};

export const getAccessRevokedEvents = async (provider, patientAddress, fromBlock = -30000) => {
  try {
    const contract = getContract(provider);
    const filter = contract.filters.AccessRevoked(null, patientAddress, null);
    const events = await contract.queryFilter(filter, fromBlock);
    return events.map(e => ({
      recordId: Number(e.args.recordId),
      patient:  e.args.patient,
      doctor:   e.args.doctor,
      txHash:   e.transactionHash,
      blockNumber: e.blockNumber,
      logIndex: e.index,
    }));
  } catch {
    return [];
  }
};

// ─────────────── 机构管理员 (HospitalAdmin) ───────────────
export const ROLE = { None: 0, Root: 1, HospitalAdmin: 2 };

export const checkRole = async (provider, address) => {
  try {
    const contract = getContract(provider);
    const role = await contract.checkRole(address);
    return Number(role);
  } catch (e) {
    // 合约未部署新版（无 checkRole）、或调用 revert 时视为无管理员权限
    if (e?.code === 'CALL_EXCEPTION' || e?.message?.includes('revert')) {
      return ROLE.None;
    }
    throw e;
  }
};

export const addDoctorOnChain = async (signer, doctorAddress, name, department) => {
  const contract = getContract(signer);
  const tx = await contract.addDoctor(doctorAddress, name, department);
  await tx.wait();
  return tx;
};

export const revokeDoctorOnChain = async (signer, doctorAddress) => {
  const contract = getContract(signer);
  const tx = await contract.revokeDoctor(doctorAddress);
  await tx.wait();
  return tx;
};

export const getDoctorInfo = async (provider, address) => {
  const contract = getContract(provider);
  const info = await contract.doctorInfo(address);
  return {
    name: info.name,
    department: info.department,
    isActive: info.isActive,
    addedAt: Number(info.addedAt),
  };
};

export const getDoctorList = async (provider) => {
  const contract = getContract(provider);
  const count = Number(await contract.getDoctorCount());
  const list = [];
  for (let i = 0; i < count; i++) {
    const addr = await contract.getDoctorAt(i);
    list.push(addr);
  }
  return list;
};

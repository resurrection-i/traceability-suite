// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MedicalRecord {

    // ─────────────── 角色与机构管理员 (Root / HospitalAdmin) ───────────────
    enum Role { None, Root, HospitalAdmin }

    struct DoctorInfo {
        string name;
        string department;
        bool isActive;
        uint256 addedAt;
    }

    address public root;
    mapping(address => Role) public roles;
    mapping(address => DoctorInfo) public doctorInfo;
    address[] public doctorAddresses;

    // ─────────────── EIP-712 域分隔符 ───────────────
    bytes32 private constant DOMAIN_TYPE_HASH = keccak256(
        "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
    );
    bytes32 private constant GRANT_ACCESS_TYPE_HASH = keccak256(
        "GrantAccess(address patient,address doctor,uint256 recordId,uint256 duration,bytes32 purpose,uint256 nonce,uint256 deadline)"
    );
    bytes32 public immutable DOMAIN_SEPARATOR;

    struct AccessPermission {
        bool isAllowed;
        uint256 expiryTime;
        bytes32 purpose;
    }

    struct Record {
        uint256 recordId;
        address patient;
        address uploader;
        string ipfsCid;
        bytes32 dataHash;
        uint256 parentId;
        bool isValid;
        uint256 timestamp;
    }

    struct AccessRequest {
        address doctor;
        uint256 recordId;
        uint256 timestamp;
        bool isPending;
    }

    uint256 private recordCounter;
    
    mapping(address => uint256[]) public patientRecords;
    mapping(address => mapping(address => mapping(uint256 => AccessPermission))) public permissions;
    mapping(address => uint256) public nonces;
    mapping(uint256 => Record) public records;
    mapping(address => bool) public registeredDoctors;
    mapping(address => bool) public registeredPatients;
    mapping(bytes32 => AccessRequest) public accessRequests;

    constructor() {
        root = msg.sender;
        roles[msg.sender] = Role.Root;
        DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                DOMAIN_TYPE_HASH,
                keccak256(bytes("MedicalRecord")),
                keccak256(bytes("1")),
                block.chainid,
                address(this)
            )
        );
    }

    modifier onlyRoot() {
        require(roles[msg.sender] == Role.Root, "Only Root");
        _;
    }

    modifier onlyHospitalAdmin() {
        require(roles[msg.sender] == Role.HospitalAdmin, "Only HospitalAdmin");
        _;
    }

    /// @notice 供前端校验：当前地址是否为 HospitalAdmin（或 Root，可选）
    function checkRole(address account) external view returns (uint8) {
        return uint8(roles[account]);
    }

    /// @notice Root 设置某地址为 HospitalAdmin
    function setHospitalAdmin(address account) external onlyRoot {
        roles[account] = Role.HospitalAdmin;
    }

    /// @notice 机构管理员录入新医生（上链后该医生可上传病历）
    function addDoctor(address doctorAddress, string memory name, string memory department) external onlyHospitalAdmin {
        require(doctorAddress != address(0), "Invalid address");
        require(!registeredDoctors[doctorAddress], "Already registered");
        registeredDoctors[doctorAddress] = true;
        doctorInfo[doctorAddress] = DoctorInfo({
            name: name,
            department: department,
            isActive: true,
            addedAt: block.timestamp
        });
        doctorAddresses.push(doctorAddress);
        emit DoctorAdded(doctorAddress, name, department, block.timestamp);
    }

    /// @notice 机构管理员注销医生资格（历史病历仍可溯源，但不能再写入新病历）
    function revokeDoctor(address doctorAddress) external onlyHospitalAdmin {
        require(registeredDoctors[doctorAddress], "Not a doctor");
        registeredDoctors[doctorAddress] = false;
        doctorInfo[doctorAddress].isActive = false;
        emit DoctorRevoked(doctorAddress, block.timestamp);
    }

    function getDoctorCount() external view returns (uint256) {
        return doctorAddresses.length;
    }

    function getDoctorAt(uint256 index) external view returns (address) {
        require(index < doctorAddresses.length, "Out of range");
        return doctorAddresses[index];
    }

    event RecordAdded(
        uint256 indexed recordId,
        address indexed patient,
        address indexed uploader,
        string ipfsCid,
        uint256 timestamp
    );

    event AccessGranted(
        uint256 indexed recordId,
        address indexed patient,
        address indexed doctor,
        uint256 expiryTime
    );

    event AccessRevoked(
        uint256 indexed recordId,
        address indexed patient,
        address indexed doctor
    );

    event AccessLog(
        uint256 indexed recordId,
        address indexed patient,
        address indexed reader,
        string action,
        uint256 timestamp
    );

    event AccessRequested(
        bytes32 indexed requestId,
        address indexed doctor,
        uint256 indexed recordId,
        uint256 timestamp
    );

    event DoctorRegistered(address indexed doctor, uint256 timestamp);
    event PatientRegistered(address indexed patient, uint256 timestamp);
    event DoctorAdded(address indexed doctor, string name, string department, uint256 timestamp);
    event DoctorRevoked(address indexed doctor, uint256 timestamp);

    modifier onlyDoctor() {
        require(registeredDoctors[msg.sender], "Not a registered doctor");
        _;
    }

    modifier onlyPatient() {
        require(registeredPatients[msg.sender], "Not a registered patient");
        _;
    }

    function registerDoctor() external {
        revert("Doctor self-registration disabled");
    }

    function registerPatient() external {
        require(!registeredPatients[msg.sender], "Already registered");
        registeredPatients[msg.sender] = true;
        emit PatientRegistered(msg.sender, block.timestamp);
    }

    function addRecord(
        address _patient,
        string memory _ipfsCid,
        bytes32 _dataHash,
        uint256 _parentId
    ) external onlyDoctor returns (uint256) {
        require(registeredPatients[_patient], "Patient not registered");
        
        recordCounter++;
        uint256 newRecordId = recordCounter;

        if (_parentId > 0) {
            require(records[_parentId].isValid, "Parent record is invalid");
            records[_parentId].isValid = false;
        }

        records[newRecordId] = Record({
            recordId: newRecordId,
            patient: _patient,
            uploader: msg.sender,
            ipfsCid: _ipfsCid,
            dataHash: _dataHash,
            parentId: _parentId,
            isValid: true,
            timestamp: block.timestamp
        });

        patientRecords[_patient].push(newRecordId);

        emit RecordAdded(newRecordId, _patient, msg.sender, _ipfsCid, block.timestamp);
        return newRecordId;
    }

    function requestAccess(uint256 _recordId) external onlyDoctor {
        require(records[_recordId].recordId != 0, "Record does not exist");
        
        bytes32 requestId = keccak256(abi.encodePacked(msg.sender, _recordId, block.timestamp));
        
        accessRequests[requestId] = AccessRequest({
            doctor: msg.sender,
            recordId: _recordId,
            timestamp: block.timestamp,
            isPending: true
        });

        emit AccessRequested(requestId, msg.sender, _recordId, block.timestamp);
    }

    function grantAccess(
        address _doctor,
        uint256 _recordId,
        uint256 _duration,
        bytes32 _purpose
    ) external {
        Record memory record = records[_recordId];
        require(record.patient == msg.sender, "Not the patient");
        require(record.isValid, "Record is not valid");
        require(registeredDoctors[_doctor], "Doctor not registered");

        uint256 expiryTime = block.timestamp + _duration;

        permissions[msg.sender][_doctor][_recordId] = AccessPermission({
            isAllowed: true,
            expiryTime: expiryTime,
            purpose: _purpose
        });

        emit AccessGranted(_recordId, msg.sender, _doctor, expiryTime);
    }

    function grantAccessWithSignature(
        address _patient,
        address _doctor,
        uint256 _recordId,
        uint256 _duration,
        bytes32 _purpose,
        uint256 _nonce,
        uint256 _deadline,
        bytes memory _signature
    ) external {
        require(block.timestamp <= _deadline, "Signature expired");
        require(_nonce == nonces[_patient], "Invalid nonce");

        bytes32 structHash = keccak256(
            abi.encode(
                GRANT_ACCESS_TYPE_HASH,
                _patient,
                _doctor,
                _recordId,
                _duration,
                _purpose,
                _nonce,
                _deadline
            )
        );

        bytes32 hash = keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash));
        address signer = recoverSigner(hash, _signature);
        
        require(signer == _patient, "Invalid signature");

        nonces[_patient]++;

        Record memory record = records[_recordId];
        require(record.patient == _patient, "Not the patient's record");
        require(record.isValid, "Record is not valid");

        uint256 expiryTime = block.timestamp + _duration;

        permissions[_patient][_doctor][_recordId] = AccessPermission({
            isAllowed: true,
            expiryTime: expiryTime,
            purpose: _purpose
        });

        emit AccessGranted(_recordId, _patient, _doctor, expiryTime);
    }

    function hasAccess(address _patient, uint256 _recordId, address _doctor) external view returns (bool, string memory) {
        Record memory record = records[_recordId];
        if (record.recordId == 0 || !record.isValid) return (false, "");
        AccessPermission memory perm = permissions[_patient][_doctor][_recordId];
        if (!perm.isAllowed || block.timestamp > perm.expiryTime) return (false, "");
        return (true, record.ipfsCid);
    }

    function revokeAccess(address _doctor, uint256 _recordId) external {
        Record memory record = records[_recordId];
        require(record.patient == msg.sender, "Not the patient");

        permissions[msg.sender][_doctor][_recordId].isAllowed = false;

        emit AccessRevoked(_recordId, msg.sender, _doctor);
    }

    function checkAccess(address _patient, uint256 _recordId) external returns (bool, string memory) {
        Record memory record = records[_recordId];
        require(record.recordId != 0, "Record does not exist");
        require(record.isValid, "Record is not valid");

        AccessPermission memory permission = permissions[_patient][msg.sender][_recordId];
        
        if (!permission.isAllowed || block.timestamp > permission.expiryTime) {
            return (false, "");
        }

        emit AccessLog(_recordId, _patient, msg.sender, "READ", block.timestamp);
        return (true, record.ipfsCid);
    }

    function getPatientRecords(address _patient) external view returns (uint256[] memory) {
        return patientRecords[_patient];
    }

    function getRecord(uint256 _recordId) external view returns (Record memory) {
        return records[_recordId];
    }

    function getPermission(
        address _patient,
        address _doctor,
        uint256 _recordId
    ) external view returns (AccessPermission memory) {
        return permissions[_patient][_doctor][_recordId];
    }

    function recoverSigner(bytes32 _hash, bytes memory _signature) internal pure returns (address) {
        require(_signature.length == 65, "Invalid signature length");

        bytes32 r;
        bytes32 s;
        uint8 v;

        assembly {
            r := mload(add(_signature, 32))
            s := mload(add(_signature, 64))
            v := byte(0, mload(add(_signature, 96)))
        }

        if (v < 27) {
            v += 27;
        }

        require(v == 27 || v == 28, "Invalid signature v value");

        return ecrecover(_hash, v, r, s);
    }
}

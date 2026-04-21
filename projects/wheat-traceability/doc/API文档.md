# API 文档

## 后端 API

### 基础信息

- **Base URL**: `http://localhost:3001`
- **Content-Type**: `application/json`

---

## IPFS 相关接口

### 1. 上传文件到 IPFS

**POST** `/api/ipfs/upload`

上传加密的医疗记录文件到IPFS。

**请求参数**

- Content-Type: `multipart/form-data`
- `file`: 文件对象
- `uploader`: 上传者地址（可选）

**响应示例**

```json
{
  "success": true,
  "ipfsHash": "QmXoyp7aNHp9VqRPFjYXnhvXqPPqJvM8YvZxJz8xKzKxKx",
  "pinSize": 1234,
  "timestamp": "2026-02-28T10:30:00.000Z"
}
```

### 2. 上传 JSON 到 IPFS

**POST** `/api/ipfs/upload-json`

上传JSON格式的加密数据到IPFS。

**请求体**

```json
{
  "data": {
    "encryptedData": {...},
    "encryptedKey": [...],
    "timestamp": 1234567890
  },
  "metadata": {
    "name": "medical-record-123",
    "keyvalues": {
      "patient": "0x...",
      "doctor": "0x..."
    }
  }
}
```

**响应示例**

```json
{
  "success": true,
  "ipfsHash": "QmXoyp7aNHp9VqRPFjYXnhvXqPPqJvM8YvZxJz8xKzKxKx",
  "pinSize": 2048,
  "timestamp": "2026-02-28T10:30:00.000Z"
}
```

### 3. 获取 IPFS 文件

**GET** `/api/ipfs/retrieve/:cid`

获取IPFS文件的访问URL。

**路径参数**

- `cid`: IPFS内容标识符

**响应示例**

```json
{
  "success": true,
  "cid": "QmXoyp7aNHp9VqRPFjYXnhvXqPPqJvM8YvZxJz8xKzKxKx",
  "url": "https://gateway.pinata.cloud/ipfs/QmXoyp..."
}
```

### 4. 测试 Pinata 连接

**GET** `/api/ipfs/test`

测试Pinata API连接状态。

**响应示例**

```json
{
  "success": true,
  "authenticated": true,
  "message": "Pinata connection successful"
}
```

---

## Gas Relayer 相关接口

### 1. 中继授权交易

**POST** `/api/relayer/grant-access`

代付Gas费用，将患者的授权签名上链。

**请求体**

```json
{
  "patient": "0x1234...",
  "doctor": "0x5678...",
  "recordId": 1,
  "duration": 3600,
  "purpose": "0xabcd...",
  "nonce": 0,
  "deadline": 1234567890,
  "signature": "0x..."
}
```

**响应示例**

```json
{
  "success": true,
  "transactionHash": "0xabcd...",
  "blockNumber": 12345,
  "gasUsed": "150000"
}
```

### 2. 获取账户 Nonce

**GET** `/api/relayer/nonce/:address`

获取指定地址的当前nonce值。

**路径参数**

- `address`: 以太坊地址

**响应示例**

```json
{
  "success": true,
  "address": "0x1234...",
  "nonce": "5"
}
```

### 3. 查询中继器余额

**GET** `/api/relayer/balance`

查询Gas中继器账户的ETH余额。

**响应示例**

```json
{
  "success": true,
  "address": "0x9876...",
  "balance": "1.5",
  "balanceWei": "1500000000000000000"
}
```

---

## 智能合约接口

### 合约地址

- **Sepolia 已部署地址**: `0xBfaCfB463823EBcB2De6642F823A354Cfd6392dC`
- 可通过环境变量 `VITE_CONTRACT_ADDRESS` 覆盖
- [Sepolia Etherscan 查看](https://sepolia.etherscan.io/address/0xBfaCfB463823EBcB2De6642F823A354Cfd6392dC)

### 主要函数

#### 1. 注册医生

```solidity
function registerDoctor() external
```

#### 2. 注册患者

```solidity
function registerPatient() external
```

#### 3. 添加病历

```solidity
function addRecord(
    address _patient,
    string memory _ipfsCid,
    bytes32 _dataHash,
    uint256 _parentId
) external returns (uint256)
```

**参数说明**

- `_patient`: 患者地址
- `_ipfsCid`: IPFS内容标识符
- `_dataHash`: 数据哈希值
- `_parentId`: 父版本ID（0表示新记录）

**返回值**

- `uint256`: 新记录的ID

#### 4. 申请访问

```solidity
function requestAccess(uint256 _recordId) external
```

#### 5. 授权访问

```solidity
function grantAccess(
    address _doctor,
    uint256 _recordId,
    uint256 _duration,
    bytes32 _purpose
) external
```

**参数说明**

- `_doctor`: 医生地址
- `_recordId`: 记录ID
- `_duration`: 授权时长（秒）
- `_purpose`: 授权目的（bytes32）

#### 6. 撤销授权

```solidity
function revokeAccess(
    address _doctor,
    uint256 _recordId
) external
```

#### 7. 检查访问权限（状态修改，记录审计日志）

```solidity
function checkAccess(
    address _patient,
    uint256 _recordId
) external returns (bool, string memory)
```

**返回值**

- `bool`: 是否有权限
- `string`: IPFS CID（有权限时返回）

#### 8. 只读权限查询（无 Gas，推荐前端使用）

```solidity
function hasAccess(
    address _patient,
    uint256 _recordId,
    address _doctor
) external view returns (bool, string memory)
```

**参数说明**

- `_patient`: 患者地址
- `_recordId`: 记录 ID
- `_doctor`: 医生地址

**返回值**

- `bool`: 是否有效授权
- `string`: IPFS CID（有权限时返回）

#### 9. EIP-712 离线签名授权（Gasless）

```solidity
function grantAccessWithSignature(
    address _patient,
    address _doctor,
    uint256 _recordId,
    uint256 _duration,
    bytes32 _purpose,
    uint256 _nonce,
    uint256 _deadline,
    bytes memory _signature
) external
```

**参数说明**

- `_signature`: 患者用 EIP-712 结构化数据签名（`signTypedData`）
- `_nonce`: 防重放，通过 `nonces(address)` 获取当前值
- `_deadline`: 签名过期时间戳（Unix 秒）
- 其余参数与 `grantAccess` 相同

**前端签名示例**

```javascript
const domain = {
  name: 'MedicalRecord', version: '1',
  chainId: 11155111,
  verifyingContract: '0xBfaCfB463823EBcB2De6642F823A354Cfd6392dC'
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
  ]
};
const signature = await signer.signTypedData(domain, types, value);
```

#### 10. 查询患者记录

```solidity
function getPatientRecords(address _patient) 
    external view returns (uint256[] memory)
```

#### 11. 获取记录详情

```solidity
function getRecord(uint256 _recordId) 
    external view returns (Record memory)
```

#### 12. 获取权限详情

```solidity
function getPermission(
    address _patient,
    address _doctor,
    uint256 _recordId
) external view returns (AccessPermission memory)
```

---

## 事件

### RecordAdded

```solidity
event RecordAdded(
    uint256 indexed recordId,
    address indexed patient,
    address indexed uploader,
    string ipfsCid,
    uint256 timestamp
)
```

### AccessGranted

```solidity
event AccessGranted(
    uint256 indexed recordId,
    address indexed patient,
    address indexed doctor,
    uint256 expiryTime
)
```

### AccessRevoked

```solidity
event AccessRevoked(
    uint256 indexed recordId,
    address indexed patient,
    address indexed doctor
)
```

### AccessLog

```solidity
event AccessLog(
    uint256 indexed recordId,
    address indexed patient,
    address indexed reader,
    string action,
    uint256 timestamp
)
```

---

## 错误处理

### 通用错误码

- `400`: 请求参数错误
- `500`: 服务器内部错误

### 错误响应格式

```json
{
  "error": "错误描述",
  "message": "详细错误信息"
}
```

---

## MySQL 缓存层接口

### 基础信息

- **Base URL**: `http://localhost:3001/api/db`
- 缓存层不可用时不影响主流程，仅加速查询

### 1. 注册/更新用户

**POST** `/api/db/users`

```json
{ "address": "0x...", "role": "doctor", "name": "李医生", "department": "神经内科" }
```

### 2. 获取用户信息

**GET** `/api/db/users/:address`

### 3. 获取医生/患者列表

- **GET** `/api/db/doctors`
- **GET** `/api/db/patients`

### 4. 缓存病历记录

**POST** `/api/db/records`

```json
{
  "record_id": 1, "patient": "0x...", "uploader": "0x...",
  "ipfs_cid": "Qm...", "data_hash": "0x...", "parent_id": 0,
  "chain_timestamp": 1709000000, "tx_hash": "0x..."
}
```

### 5. 查询患者病历

**GET** `/api/db/records/patient/:address`

### 6. 查询医生上传记录

**GET** `/api/db/records/uploader/:address`

### 7. 写入访问日志

**POST** `/api/db/access-logs`

```json
{ "action": "grant", "record_id": 1, "patient": "0x...", "doctor": "0x...", "duration": 86400, "purpose": "0x..." }
```

### 8. 查询访问日志（分页）

- **GET** `/api/db/access-logs/patient/:address?page=1&limit=20`
- **GET** `/api/db/access-logs/doctor/:address?page=1&limit=20`

### 9. 统计面板

**GET** `/api/db/stats`

**响应示例**

```json
{
  "success": true,
  "stats": {
    "totalUsers": 5, "totalDoctors": 2, "totalPatients": 3,
    "totalRecords": 12, "totalLogs": 28,
    "recentRecords": 4, "recentLogs": 10,
    "actionStats": { "grant": 15, "revoke": 3, "request": 8, "view": 2 }
  }
}
```

---

## 使用示例

### 完整上传流程

```javascript
// 1. 加密数据
const aesKey = await generateAESKey();
const encrypted = await encryptData(recordData, aesKey);
const exportedKey = await exportKey(aesKey);

// 2. 上传到IPFS
const response = await fetch('http://localhost:3001/api/ipfs/upload-json', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    data: {
      encryptedData: encrypted,
      encryptedKey: exportedKey,
      timestamp: Date.now()
    },
    metadata: {
      name: 'medical-record',
      keyvalues: { patient: patientAddress }
    }
  })
});

const { ipfsHash } = await response.json();

// 3. 上链
const dataHash = await hashData(recordData);
const tx = await contract.addRecord(
  patientAddress,
  ipfsHash,
  dataHash,
  0
);
await tx.wait();
```

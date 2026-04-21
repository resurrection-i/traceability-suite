// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title FoodTraceability
 * @dev 烘焙食品安全轻溯源智能合约
 * @notice 本合约用于存储食品溯源数据的哈希值，实现防篡改功能
 */
contract FoodTraceability {
    
    // ============================================
    // 数据结构定义
    // ============================================
    
    /**
     * @dev 溯源记录结构体
     */
    struct TraceRecord {
        string batchNo;           // 批次号
        string stage;             // 环节阶段 (production/logistics/retail)
        string dataHash;          // 数据哈希值
        address uploader;         // 上传者地址
        uint256 timestamp;        // 上传时间戳
        bool exists;              // 记录是否存在
    }
    
    /**
     * @dev 批次信息结构体
     */
    struct BatchInfo {
        string batchNo;           // 批次号
        string productName;       // 产品名称
        address producer;         // 生产商地址
        uint256 createTime;       // 创建时间
        bool exists;              // 批次是否存在
        uint256 recordCount;      // 记录数量
    }
    
    // ============================================
    // 状态变量
    // ============================================
    
    address public owner;                                          // 合约所有者
    uint256 public totalBatches;                                   // 总批次数
    uint256 public totalRecords;                                   // 总记录数
    
    mapping(string => BatchInfo) public batches;                   // 批次号 => 批次信息
    mapping(string => TraceRecord[]) public batchRecords;          // 批次号 => 溯源记录数组
    mapping(string => mapping(string => bool)) public stageUploaded; // 批次号 => 阶段 => 是否已上传
    mapping(address => uint256) public userUploadCount;            // 用户地址 => 上传次数
    
    string[] public batchList;                                     // 所有批次号列表
    
    // ============================================
    // 事件定义
    // ============================================
    
    event BatchCreated(
        string indexed batchNo,
        string productName,
        address indexed producer,
        uint256 timestamp
    );
    
    event RecordAdded(
        string indexed batchNo,
        string stage,
        string dataHash,
        address indexed uploader,
        uint256 timestamp
    );
    
    event RecordVerified(
        string indexed batchNo,
        uint256 recordIndex,
        bool isValid,
        uint256 timestamp
    );
    
    // ============================================
    // 修饰器
    // ============================================
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier batchExists(string memory _batchNo) {
        require(batches[_batchNo].exists, "Batch does not exist");
        _;
    }
    
    modifier stageNotUploaded(string memory _batchNo, string memory _stage) {
        require(!stageUploaded[_batchNo][_stage], "Stage already uploaded");
        _;
    }
    
    // ============================================
    // 构造函数
    // ============================================
    
    constructor() {
        owner = msg.sender;
        totalBatches = 0;
        totalRecords = 0;
    }
    
    // ============================================
    // 核心功能函数
    // ============================================
    
    /**
     * @dev 创建新批次
     * @param _batchNo 批次号
     * @param _productName 产品名称
     */
    function createBatch(
        string memory _batchNo,
        string memory _productName
    ) public {
        require(!batches[_batchNo].exists, "Batch already exists");
        require(bytes(_batchNo).length > 0, "Batch number cannot be empty");
        require(bytes(_productName).length > 0, "Product name cannot be empty");
        
        batches[_batchNo] = BatchInfo({
            batchNo: _batchNo,
            productName: _productName,
            producer: msg.sender,
            createTime: block.timestamp,
            exists: true,
            recordCount: 0
        });
        
        batchList.push(_batchNo);
        totalBatches++;
        
        emit BatchCreated(_batchNo, _productName, msg.sender, block.timestamp);
    }
    
    /**
     * @dev 添加溯源记录
     * @param _batchNo 批次号
     * @param _stage 环节阶段
     * @param _dataHash 数据哈希值
     */
    function addRecord(
        string memory _batchNo,
        string memory _stage,
        string memory _dataHash
    ) public batchExists(_batchNo) stageNotUploaded(_batchNo, _stage) {
        require(bytes(_dataHash).length > 0, "Data hash cannot be empty");
        require(
            keccak256(bytes(_stage)) == keccak256(bytes("production")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("production_process")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("quality_check")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("logistics")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("logistics_pickup")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("logistics_transit")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("retail")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("retail_receipt")) ||
            keccak256(bytes(_stage)) == keccak256(bytes("on_sale")),
            "Invalid stage"
        );
        
        TraceRecord memory newRecord = TraceRecord({
            batchNo: _batchNo,
            stage: _stage,
            dataHash: _dataHash,
            uploader: msg.sender,
            timestamp: block.timestamp,
            exists: true
        });
        
        batchRecords[_batchNo].push(newRecord);
        stageUploaded[_batchNo][_stage] = true;
        batches[_batchNo].recordCount++;
        userUploadCount[msg.sender]++;
        totalRecords++;
        
        emit RecordAdded(_batchNo, _stage, _dataHash, msg.sender, block.timestamp);
    }
    
    /**
     * @dev 验证数据哈希
     * @param _batchNo 批次号
     * @param _recordIndex 记录索引
     * @param _dataHash 待验证的数据哈希
     * @return 是否匹配
     */
    function verifyRecord(
        string memory _batchNo,
        uint256 _recordIndex,
        string memory _dataHash
    ) public batchExists(_batchNo) returns (bool) {
        require(_recordIndex < batchRecords[_batchNo].length, "Invalid record index");
        
        TraceRecord memory record = batchRecords[_batchNo][_recordIndex];
        bool isValid = keccak256(bytes(record.dataHash)) == keccak256(bytes(_dataHash));
        
        emit RecordVerified(_batchNo, _recordIndex, isValid, block.timestamp);
        
        return isValid;
    }
    
    // ============================================
    // 查询函数
    // ============================================
    
    /**
     * @dev 获取批次信息
     * @param _batchNo 批次号
     */
    function getBatchInfo(string memory _batchNo) 
        public 
        view 
        batchExists(_batchNo) 
        returns (
            string memory batchNo,
            string memory productName,
            address producer,
            uint256 createTime,
            uint256 recordCount
        ) 
    {
        BatchInfo memory batch = batches[_batchNo];
        return (
            batch.batchNo,
            batch.productName,
            batch.producer,
            batch.createTime,
            batch.recordCount
        );
    }
    
    /**
     * @dev 获取批次的所有记录数量
     * @param _batchNo 批次号
     */
    function getRecordCount(string memory _batchNo) 
        public 
        view 
        batchExists(_batchNo) 
        returns (uint256) 
    {
        return batchRecords[_batchNo].length;
    }
    
    /**
     * @dev 获取指定记录
     * @param _batchNo 批次号
     * @param _index 记录索引
     */
    function getRecord(string memory _batchNo, uint256 _index)
        public
        view
        batchExists(_batchNo)
        returns (
            string memory batchNo,
            string memory stage,
            string memory dataHash,
            address uploader,
            uint256 timestamp
        )
    {
        require(_index < batchRecords[_batchNo].length, "Invalid index");
        TraceRecord memory record = batchRecords[_batchNo][_index];
        return (
            record.batchNo,
            record.stage,
            record.dataHash,
            record.uploader,
            record.timestamp
        );
    }
    
    /**
     * @dev 获取批次的所有记录
     * @param _batchNo 批次号
     */
    function getAllRecords(string memory _batchNo)
        public
        view
        batchExists(_batchNo)
        returns (TraceRecord[] memory)
    {
        return batchRecords[_batchNo];
    }
    
    /**
     * @dev 检查某阶段是否已上传
     * @param _batchNo 批次号
     * @param _stage 阶段
     */
    function isStageUploaded(string memory _batchNo, string memory _stage)
        public
        view
        returns (bool)
    {
        return stageUploaded[_batchNo][_stage];
    }
    
    /**
     * @dev 获取所有批次号
     */
    function getAllBatches() public view returns (string[] memory) {
        return batchList;
    }
    
    /**
     * @dev 获取用户上传次数
     * @param _user 用户地址
     */
    function getUserUploadCount(address _user) public view returns (uint256) {
        return userUploadCount[_user];
    }
    
    /**
     * @dev 获取合约统计信息
     */
    function getStatistics() 
        public 
        view 
        returns (
            uint256 _totalBatches,
            uint256 _totalRecords,
            address _owner
        ) 
    {
        return (totalBatches, totalRecords, owner);
    }
}

/**
 * 区块链配置模块
 */
const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let provider = null;
let contract = null;
let signer = null;

/**
 * 初始化区块链连接
 */
async function initBlockchain() {
    try {
        // 连接到本地 Hardhat 节点
        const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545';
        provider = new ethers.JsonRpcProvider(rpcUrl);
        
        // 测试连接
        const network = await provider.getNetwork();
        console.log('✓ 区块链网络连接成功, Chain ID:', network.chainId.toString());
        
        // 加载合约
        await loadContract();
        
        return true;
    } catch (error) {
        console.error('✗ 区块链连接失败:', error.message);
        return false;
    }
}

/**
 * 加载智能合约
 */
async function loadContract() {
    try {
        // 读取合约 ABI
        const artifactPath = path.join(__dirname, '../../artifacts/contracts/FoodTraceability.sol/FoodTraceability.json');
        
        if (!fs.existsSync(artifactPath)) {
            console.warn('⚠ 合约 ABI 文件不存在，请先编译合约');
            return false;
        }
        
        const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
        const contractABI = artifact.abi;
        
        // 获取合约地址
        const contractAddress = process.env.CONTRACT_ADDRESS;
        
        if (!contractAddress) {
            console.warn('⚠ 未配置合约地址，请先部署合约');
            return false;
        }
        
        // 创建签名者
        const privateKey = process.env.PRIVATE_KEY;
        if (privateKey) {
            signer = new ethers.Wallet(privateKey, provider);
            contract = new ethers.Contract(contractAddress, contractABI, signer);
            console.log('✓ 智能合约加载成功 (带签名者)');
        } else {
            // 使用 Hardhat 默认账户
            const accounts = await provider.listAccounts();
            if (accounts.length > 0) {
                signer = await provider.getSigner(0);
                contract = new ethers.Contract(contractAddress, contractABI, signer);
                console.log('✓ 智能合约加载成功 (使用默认账户)');
            } else {
                contract = new ethers.Contract(contractAddress, contractABI, provider);
                console.log('✓ 智能合约加载成功 (只读模式)');
            }
        }
        
        return true;
    } catch (error) {
        console.error('✗ 合约加载失败:', error.message);
        return false;
    }
}

/**
 * 获取合约实例
 */
function getContract() {
    if (!contract) {
        throw new Error('合约未初始化，请先调用 initBlockchain()');
    }
    return contract;
}

/**
 * 获取 Provider
 */
function getProvider() {
    if (!provider) {
        throw new Error('Provider 未初始化');
    }
    return provider;
}

/**
 * 获取 Signer
 */
function getSigner() {
    if (!signer) {
        throw new Error('Signer 未初始化');
    }
    return signer;
}

/**
 * 等待交易确认
 */
async function waitForTransaction(txHash, confirmations = 1) {
    try {
        const receipt = await provider.waitForTransaction(txHash, confirmations);
        return receipt;
    } catch (error) {
        console.error('等待交易确认失败:', error);
        throw error;
    }
}

/**
 * 根据用户角色获取对应的签名者
 */
async function getSignerByRole(role) {
    const roleAccountMap = {
        'admin': 0,
        'producer': 1,
        'logistics': 2,
        'retailer': 3,
        'consumer': 4
    };
    
    const accountIndex = roleAccountMap[role] || 0;
    
    try {
        const accounts = await provider.listAccounts();
        if (accounts.length > accountIndex) {
            return await provider.getSigner(accountIndex);
        }
        // 如果账户不足，返回默认签名者
        return signer || await provider.getSigner(0);
    } catch (error) {
        console.error('获取签名者失败:', error);
        return signer; // 返回默认签名者
    }
}

module.exports = {
    initBlockchain,
    loadContract,
    getContract,
    getProvider,
    getSigner,
    getSignerByRole,
    waitForTransaction
};

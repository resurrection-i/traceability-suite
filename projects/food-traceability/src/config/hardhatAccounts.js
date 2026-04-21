/**
 * Hardhat本地测试账户配置
 * 这些是Hardhat默认提供的测试账户，私钥是公开的，仅用于本地开发
 */

const hardhatAccounts = {
    admin: {
        address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
        privateKey: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
        role: '管理员'
    },
    producer: {
        address: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
        privateKey: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
        role: '生产商'
    },
    logistics: {
        address: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
        privateKey: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
        role: '物流商'
    },
    retailer: {
        address: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        privateKey: '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6',
        role: '零售商'
    },
    consumer: {
        address: '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65',
        privateKey: '0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a',
        role: '消费者'
    }
};

/**
 * 根据用户角色获取对应的账户信息
 */
function getAccountByRole(role) {
    const roleMap = {
        'admin': hardhatAccounts.admin,
        'producer': hardhatAccounts.producer,
        'logistics': hardhatAccounts.logistics,
        'retailer': hardhatAccounts.retailer,
        'consumer': hardhatAccounts.consumer
    };
    
    return roleMap[role] || hardhatAccounts.producer; // 默认返回生产商账户
}

/**
 * 根据钱包地址获取角色
 */
function getRoleByAddress(address) {
    const addressLower = address.toLowerCase();
    for (const [role, account] of Object.entries(hardhatAccounts)) {
        if (account.address.toLowerCase() === addressLower) {
            return role;
        }
    }
    return null;
}

/**
 * 验证地址是否为已知的hardhat账户
 */
function isValidHardhatAccount(address) {
    return getRoleByAddress(address) !== null;
}

module.exports = {
    hardhatAccounts,
    getAccountByRole,
    getRoleByAddress,
    isValidHardhatAccount
};

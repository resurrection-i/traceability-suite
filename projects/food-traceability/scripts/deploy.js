/**
 * 智能合约部署脚本
 */
const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log("\n========================================");
    console.log("开始部署智能合约...");
    console.log("========================================\n");

    // 获取部署账户
    const [deployer] = await hre.ethers.getSigners();
    console.log("部署账户地址:", deployer.address);
    
    // 获取账户余额
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log("账户余额:", hre.ethers.formatEther(balance), "ETH\n");

    // 部署合约
    console.log("正在部署 FoodTraceability 合约...");
    const FoodTraceability = await hre.ethers.getContractFactory("FoodTraceability");
    const contract = await FoodTraceability.deploy();
    
    await contract.waitForDeployment();
    
    const contractAddress = await contract.getAddress();
    
    console.log("\n========================================");
    console.log("✓ 合约部署成功！");
    console.log("========================================");
    console.log("合约地址:", contractAddress);
    console.log("部署者:", deployer.address);
    console.log("网络:", hre.network.name);
    console.log("========================================\n");

    // 更新 .env 文件
    const envPath = path.join(__dirname, '../.env');
    let envContent = '';
    
    if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf8');
        
        // 更新或添加合约地址
        if (envContent.includes('CONTRACT_ADDRESS=')) {
            envContent = envContent.replace(
                /CONTRACT_ADDRESS=.*/,
                `CONTRACT_ADDRESS=${contractAddress}`
            );
        } else {
            envContent += `\nCONTRACT_ADDRESS=${contractAddress}\n`;
        }
        
        // 如果没有私钥，添加部署者的地址（仅用于开发）
        if (!envContent.includes('PRIVATE_KEY=') || envContent.includes('PRIVATE_KEY=\n')) {
            console.log("提示: 如需使用特定账户，请在 .env 文件中设置 PRIVATE_KEY");
        }
        
        fs.writeFileSync(envPath, envContent);
        console.log("✓ .env 文件已更新\n");
    }

    // 保存部署信息到文件
    const deploymentInfo = {
        contractAddress: contractAddress,
        deployer: deployer.address,
        network: hre.network.name,
        deployTime: new Date().toISOString(),
        blockNumber: await hre.ethers.provider.getBlockNumber()
    };
    
    const deploymentPath = path.join(__dirname, '../deployment.json');
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log("✓ 部署信息已保存到 deployment.json\n");

    // 验证合约功能
    console.log("正在验证合约功能...");
    try {
        const stats = await contract.getStatistics();
        console.log("✓ 合约功能正常");
        console.log("  - 总批次数:", stats[0].toString());
        console.log("  - 总记录数:", stats[1].toString());
        console.log("  - 合约所有者:", stats[2]);
    } catch (error) {
        console.error("✗ 合约验证失败:", error.message);
    }

    console.log("\n========================================");
    console.log("部署完成！");
    console.log("========================================");
    console.log("\n下一步：");
    console.log("1. 启动后端服务: npm start");
    console.log("2. 测试 API 接口");
    console.log("3. 开始使用系统\n");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("\n部署失败:", error);
        process.exit(1);
    });

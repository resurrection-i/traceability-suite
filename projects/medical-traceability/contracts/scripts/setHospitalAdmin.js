const hre = require("hardhat");

// 将指定地址设为机构管理员 (HospitalAdmin)
// 仅合约 Root（部署者）可调用
//
// 使用方式（在 contracts 目录下）：
//   set ADMIN_ADDRESS=0x要设为管理员的钱包地址
//   set PRIVATE_KEY=Root账户的私钥（无 0x 前缀）
//   npx hardhat run scripts/setHospitalAdmin.js --network sepolia
//
// 若设置 USE_SIGNER_AS_ADMIN=1，则把当前 PRIVATE_KEY 对应的钱包设为管理员
// （此时 PRIVATE_KEY 应为 Root 的私钥，且会把该 Root 账户同时设为 HospitalAdmin）
const CONTRACT_ADDRESS =
  process.env.CONTRACT_ADDRESS || "0xBfaCfB463823EBcB2De6642F823A354Cfd6392dC";

async function main() {
  if (!process.env.PRIVATE_KEY) {
    console.error("请设置环境变量 PRIVATE_KEY（Root 账户私钥，无 0x 前缀）");
    process.exit(1);
  }

  const [signer] = await hre.ethers.getSigners();
  const adminAddress =
    process.env.USE_SIGNER_AS_ADMIN === "1"
      ? signer.address
      : (process.env.ADMIN_ADDRESS || "").trim();

  if (!adminAddress) {
    console.error(
      "请设置 ADMIN_ADDRESS（要设为管理员的钱包地址），或设置 USE_SIGNER_AS_ADMIN=1 将当前账户设为管理员"
    );
    process.exit(1);
  }

  if (adminAddress.toLowerCase() === CONTRACT_ADDRESS.toLowerCase()) {
    console.error("错误：不能把合约地址设为管理员，请填写钱包地址（EOA）。");
    process.exit(1);
  }

  console.log("合约地址:", CONTRACT_ADDRESS);
  console.log("当前操作账户 (需为 Root):", signer.address);
  console.log("将要设为管理员的地址:", adminAddress);

  const medicalRecord = await hre.ethers.getContractAt(
    "MedicalRecord",
    CONTRACT_ADDRESS
  );

  const tx = await medicalRecord.setHospitalAdmin(adminAddress);
  console.log("交易已发送:", tx.hash);
  await tx.wait();
  console.log("已成功将", adminAddress, "设为 HospitalAdmin。");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

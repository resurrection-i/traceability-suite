const hre = require("hardhat");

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
    console.error("请设置 ADMIN_ADDRESS，或设置 USE_SIGNER_AS_ADMIN=1 使用当前签名账户");
    process.exit(1);
  }

  if (adminAddress.toLowerCase() === CONTRACT_ADDRESS.toLowerCase()) {
    console.error("错误：不能把合约地址设置为管理员，请填写钱包地址（EOA）。");
    process.exit(1);
  }

  console.log("合约地址:", CONTRACT_ADDRESS);
  console.log("当前操作账户（需为 Root）:", signer.address);
  console.log("将要设置为监管管理员的地址:", adminAddress);

  const contract = await hre.ethers.getContractAt("WheatTraceability", CONTRACT_ADDRESS);

  const tx = await contract.setHospitalAdmin(adminAddress);
  console.log("交易已发送:", tx.hash);
  await tx.wait();
  console.log("已成功将", adminAddress, "设置为 HospitalAdmin。");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

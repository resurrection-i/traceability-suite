const express = require('express');
const router = express.Router();
const { ethers } = require('ethers');
const { AccessLog } = require('../models');

const contractABI = [
  "function grantAccessWithSignature(address _patient, address _doctor, uint256 _recordId, uint256 _duration, bytes32 _purpose, uint256 _nonce, uint256 _deadline, bytes memory _signature) external",
  "function nonces(address) view returns (uint256)"
];

let _provider = null;
let _wallet = null;
let _contract = null;

const getRelayer = () => {
  if (!process.env.RPC_URL || !process.env.RELAYER_PRIVATE_KEY || !process.env.CONTRACT_ADDRESS) {
    throw new Error('Relayer not configured. Please set RPC_URL, RELAYER_PRIVATE_KEY, and CONTRACT_ADDRESS in backend/.env');
  }
  if (!_contract) {
    _provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
    _wallet   = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY, _provider);
    _contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, contractABI, _wallet);
  }
  return { provider: _provider, wallet: _wallet, contract: _contract };
};

router.post('/grant-access', async (req, res) => {
  try {
    const {
      patient,
      doctor,
      recordId,
      duration,
      purpose,
      nonce,
      deadline,
      signature
    } = req.body;

    if (!patient || !doctor || !recordId || !duration || !purpose || nonce === undefined || !deadline || !signature) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    if (Date.now() / 1000 > deadline) {
      return res.status(400).json({ error: 'Signature expired' });
    }

    const { contract } = getRelayer();

    const currentNonce = await contract.nonces(patient);
    if (currentNonce.toString() !== nonce.toString()) {
      return res.status(400).json({ error: 'Invalid nonce' });
    }

    const tx = await contract.grantAccessWithSignature(
      patient,
      doctor,
      recordId,
      duration,
      purpose,
      nonce,
      deadline,
      signature
    );

    const receipt = await tx.wait();

    // 同步写入DB访问日志（非阻塞，失败不影响主流程）
    try {
      await AccessLog.create({
        action: 'grant',
        record_id: Number(recordId),
        patient: patient.toLowerCase(),
        doctor: doctor.toLowerCase(),
        duration: Number(duration),
        expiry_time: Math.floor(Date.now() / 1000) + Number(duration),
        purpose: purpose,
        tx_hash: receipt.hash,
      });
    } catch (dbErr) {
      console.warn('DB sync warning (grant-access):', dbErr.message);
    }

    res.json({
      success: true,
      transactionHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString()
    });
  } catch (error) {
    console.error('Relayer error:', error);
    res.status(500).json({ 
      error: 'Failed to relay transaction',
      message: error.message 
    });
  }
});

router.get('/nonce/:address', async (req, res) => {
  try {
    const { address } = req.params;
    
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid address' });
    }

    const { contract } = getRelayer();
    const nonce = await contract.nonces(address);

    res.json({
      success: true,
      address,
      nonce: nonce.toString()
    });
  } catch (error) {
    console.error('Nonce fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch nonce',
      message: error.message 
    });
  }
});

router.get('/balance', async (req, res) => {
  try {
    const { provider, wallet } = getRelayer();
    const balance = await provider.getBalance(wallet.address);

    res.json({
      success: true,
      address: wallet.address,
      balance: ethers.formatEther(balance),
      balanceWei: balance.toString()
    });
  } catch (error) {
    console.error('Balance fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch balance',
      message: error.message 
    });
  }
});

module.exports = router;

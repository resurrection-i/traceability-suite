const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');

dotenv.config();

const ipfsRoutes = require('./routes/ipfs');
const relayerRoutes = require('./routes/relayer');
const dbRoutes = require('./routes/db');
const aiRoutes = require('./routes/ai');
const { initDB } = require('./models');

const app = express();
const PORT = process.env.PORT || 3001;

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP'
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(limiter);

app.use('/api/ipfs', ipfsRoutes);
app.use('/api/relayer', relayerRoutes);
app.use('/api/db', dbRoutes);
app.use('/api/ai', aiRoutes);

app.get('/health', async (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    contractAddress: process.env.CONTRACT_ADDRESS || '',
    rpcUrl: process.env.RPC_URL || ''
  });
});

app.listen(PORT, async () => {
  console.log(`Backend server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  await initDB();
});

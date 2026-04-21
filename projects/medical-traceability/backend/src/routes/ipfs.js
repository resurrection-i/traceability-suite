const express = require('express');
const router = express.Router();
const pinataSDK = require('@pinata/sdk');
const multer = require('multer');
const { Readable } = require('stream');

const upload = multer({ storage: multer.memoryStorage() });

let _pinata = null;
const getPinata = () => {
  if (!_pinata) {
    if (!process.env.PINATA_API_KEY || !process.env.PINATA_SECRET_KEY) {
      throw new Error('Pinata API keys not configured. Please set PINATA_API_KEY and PINATA_SECRET_KEY in backend/.env');
    }
    _pinata = new pinataSDK(process.env.PINATA_API_KEY, process.env.PINATA_SECRET_KEY);
  }
  return _pinata;
};

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const options = {
      pinataMetadata: {
        name: req.body.filename || 'medical-record',
        keyvalues: {
          uploadedBy: req.body.uploader || 'unknown',
          timestamp: new Date().toISOString()
        }
      }
    };

    const stream = Readable.from(req.file.buffer);
    stream.path = req.file.originalname;
    const result = await getPinata().pinFileToIPFS(stream, options);

    res.json({
      success: true,
      ipfsHash: result.IpfsHash,
      pinSize: result.PinSize,
      timestamp: result.Timestamp
    });
  } catch (error) {
    console.error('IPFS upload error:', error);
    res.status(500).json({ 
      error: 'Failed to upload to IPFS',
      message: error.message 
    });
  }
});

router.post('/upload-json', async (req, res) => {
  try {
    const { data, metadata } = req.body;

    if (!data) {
      return res.status(400).json({ error: 'No data provided' });
    }

    const options = {
      pinataMetadata: {
        name: metadata?.name || 'medical-record-json',
        keyvalues: metadata?.keyvalues || {}
      }
    };

    const result = await getPinata().pinJSONToIPFS(data, options);

    res.json({
      success: true,
      ipfsHash: result.IpfsHash,
      pinSize: result.PinSize,
      timestamp: result.Timestamp
    });
  } catch (error) {
    console.error('IPFS JSON upload error:', error);
    res.status(500).json({ 
      error: 'Failed to upload JSON to IPFS',
      message: error.message 
    });
  }
});

// 多文件上传（化验单/影像）
router.post('/upload-files', upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    const results = [];
    for (const file of req.files) {
      const options = {
        pinataMetadata: {
          name: file.originalname || `medical-image-${Date.now()}`,
          keyvalues: {
            uploader: req.body.uploader || 'unknown',
            type: req.body.type || 'medical-image',
            timestamp: new Date().toISOString()
          }
        }
      };

      const stream = Readable.from(file.buffer);
      stream.path = file.originalname;
      const result = await getPinata().pinFileToIPFS(stream, options);

      results.push({
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        ipfsHash: result.IpfsHash,
      });
    }

    res.json({ success: true, files: results });
  } catch (error) {
    console.error('IPFS multi-file upload error:', error);
    res.status(500).json({ error: 'Failed to upload files', message: error.message });
  }
});

router.get('/retrieve/:cid', async (req, res) => {
  try {
    const { cid } = req.params;
    
    const url = `https://gateway.pinata.cloud/ipfs/${cid}`;
    
    res.json({
      success: true,
      cid,
      url
    });
  } catch (error) {
    console.error('IPFS retrieve error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve from IPFS',
      message: error.message 
    });
  }
});

router.get('/test', async (req, res) => {
  try {
    const result = await getPinata().testAuthentication();
    res.json({
      success: true,
      authenticated: result.authenticated,
      message: 'Pinata connection successful'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Pinata authentication failed',
      message: error.message
    });
  }
});

module.exports = router;

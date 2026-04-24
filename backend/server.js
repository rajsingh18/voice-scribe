// ============================================================
// VoiceScribe Backend Server
// Single file Node.js backend for speech-to-text transcription
// ============================================================

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

// ============================================================
// Configuration
// ============================================================
const CONFIG = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  ASSEMBLYAI_API_KEY: process.env.ASSEMBLYAI_API_KEY || '',
  ASSEMBLYAI_BASE_URL: 'https://api.assemblyai.com/v2',
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024,
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(','),
  
  ALLOWED_MIME_TYPES: [
    'audio/mpeg',
    'audio/wav',
    'audio/wave',
    'audio/x-wav',
    'audio/flac',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/ogg',
    'audio/webm',
    'audio/x-ms-wma',
    'audio/amr',
    'application/octet-stream',
  ],
  
  LANGUAGES: {
    'en-US': 'en_us',
    'en-GB': 'en_uk',
    'hi-IN': 'hi',
    'mr-IN': 'mr',
    'ko-KR': 'ko',
    'ja-JP': 'ja',
    'zh-CN': 'zh',
    'zh-TW': 'zh_tw',
    'es-ES': 'es',
    'fr-FR': 'fr',
    'de-DE': 'de',
    'ar-SA': 'ar',
    'ru-RU': 'ru',
    'pt-BR': 'pt',
    'it-IT': 'it',
    'th-TH': 'th',
    'vi-VN': 'vi',
    'tr-TR': 'tr',
    'nl-NL': 'nl',
    'pl-PL': 'pl',
  }
};

// ============================================================
// Express App Setup
// ============================================================
const app = express();

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (CONFIG.ALLOWED_ORIGINS.indexOf(origin) !== -1 || CONFIG.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ============================================================
// Multer Configuration
// ============================================================
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname) || '.audio';
    cb(null, `audio-${uniqueSuffix}${extension}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (CONFIG.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed types: audio files (MP3, WAV, FLAC, etc.)`), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: CONFIG.MAX_FILE_SIZE,
    files: 1
  }
});

// ============================================================
// Utility Functions
// ============================================================

const uploadToAssemblyAI = async (filePath) => {
  try {
    const fileData = await fs.readFile(filePath);
    const fileName = path.basename(filePath);
    
    // Detect correct MIME type based on file extension
    const mimeTypes = {
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.wave': 'audio/wav',
      '.flac': 'audio/flac',
      '.m4a': 'audio/mp4',
      '.aac': 'audio/aac',
      '.ogg': 'audio/ogg',
      '.oga': 'audio/ogg',
      '.webm': 'audio/webm',
      '.wma': 'audio/x-ms-wma',
      '.amr': 'audio/amr',
    };
    
    const ext = path.extname(fileName).toLowerCase();
    const contentType = mimeTypes[ext] || 'audio/mpeg';
    
    console.log(`Uploading file: ${fileName}, detected type: ${contentType}`);

    // Create form data with proper content type
    const form = new FormData();
    form.append('file', fileData, {
      filename: fileName,
      contentType: contentType
    });

    const response = await axios.post(
      `${CONFIG.ASSEMBLYAI_BASE_URL}/upload`,
      form,
      {
        headers: {
          'authorization': CONFIG.ASSEMBLYAI_API_KEY,
          ...form.getHeaders()
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      }
    );

    return response.data.upload_url;
  } catch (error) {
    console.error('Upload to AssemblyAI failed:', error.response?.data || error.message);
    throw new Error('Failed to upload audio file to transcription service');
  }
};

const startTranscription = async (audioUrl, languageCode = null) => {
  try {
    const payload = {
      audio_url: audioUrl,
      speech_models: ['universal-3-pro', 'universal-2'],
      punctuate: true,
      format_text: true,
    };

    if (languageCode && CONFIG.LANGUAGES[languageCode]) {
      payload.language_code = CONFIG.LANGUAGES[languageCode];
    } else {
      payload.language_detection = true;
    }

    console.log('Transcription payload:', JSON.stringify(payload, null, 2));

    const response = await axios.post(
      `${CONFIG.ASSEMBLYAI_BASE_URL}/transcript`,
      payload,
      {
        headers: {
          'authorization': CONFIG.ASSEMBLYAI_API_KEY,
          'content-type': 'application/json'
        }
      }
    );

    return response.data.id;
  } catch (error) {
    console.error('Start transcription failed:', error.response?.data || error.message);
    if (error.response?.data?.error) {
      throw new Error(`Transcription failed: ${error.response.data.error}`);
    }
    throw new Error('Failed to start transcription');
  }
};

const pollTranscriptionResult = async (transcriptId) => {
  const maxAttempts = 120;
  let attempts = 0;

  while (attempts < maxAttempts) {
    try {
      const response = await axios.get(
        `${CONFIG.ASSEMBLYAI_BASE_URL}/transcript/${transcriptId}`,
        {
          headers: {
            'authorization': CONFIG.ASSEMBLYAI_API_KEY
          }
        }
      );

      const data = response.data;

      console.log(`Polling status (attempt ${attempts + 1}): ${data.status}`);

      if (data.status === 'completed') {
        console.log(`Model used: ${data.speech_model_used}`);
        return {
          text: data.text,
          confidence: data.confidence,
          language: data.language_code,
          duration: data.audio_duration,
          modelUsed: data.speech_model_used,
          words: data.words?.map(w => ({
            text: w.text,
            start: w.start,
            end: w.end,
            confidence: w.confidence
          }))
        };
      }

      if (data.status === 'error') {
        throw new Error(`Transcription failed: ${data.error}`);
      }

      await new Promise(resolve => setTimeout(resolve, 5000));
      attempts++;

    } catch (error) {
      if (error.message.includes('Transcription failed')) {
        throw error;
      }
      console.error('Polling error:', error.message);
      throw new Error('Failed to check transcription status');
    }
  }

  throw new Error('Transcription timed out. Please try again.');
};

const cleanupFile = async (filePath) => {
  try {
    await fs.unlink(filePath);
    console.log('Cleaned up file:', filePath);
  } catch (error) {
    console.error('File cleanup failed:', error.message);
  }
};

// ============================================================
// API Routes
// ============================================================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'VoiceScribe server is running',
    timestamp: new Date().toISOString(),
    version: '1.3.0',
    environment: CONFIG.NODE_ENV,
    assemblyaiConfigured: !!CONFIG.ASSEMBLYAI_API_KEY && CONFIG.ASSEMBLYAI_API_KEY !== 'your_assemblyai_api_key_here'
  });
});

app.get('/api/languages', (req, res) => {
  res.json({
    success: true,
    languages: CONFIG.LANGUAGES
  });
});

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  const filePath = req.file?.path;
  const language = req.body?.language || null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No audio file provided. Please upload an audio file.'
      });
    }

    if (!CONFIG.ASSEMBLYAI_API_KEY || CONFIG.ASSEMBLYAI_API_KEY === 'your_assemblyai_api_key_here') {
      return res.status(500).json({
        success: false,
        error: 'AssemblyAI API key is not configured on the server.'
      });
    }

    console.log('Processing file:', {
      name: req.file.originalname,
      size: req.file.size,
      type: req.file.mimetype,
      language: language || 'auto-detect'
    });

    console.log('Step 1: Uploading to AssemblyAI...');
    const audioUrl = await uploadToAssemblyAI(filePath);
    console.log('Upload successful:', audioUrl);

    console.log('Step 2: Starting transcription...');
    const transcriptId = await startTranscription(audioUrl, language);
    console.log('Transcription started, ID:', transcriptId);

    console.log('Step 3: Waiting for transcription to complete...');
    const result = await pollTranscriptionResult(transcriptId);
    console.log('Transcription completed successfully');

    await cleanupFile(filePath);

    res.json({
      success: true,
      transcription: result.text,
      confidence: result.confidence,
      language: result.language,
      duration: result.duration,
      modelUsed: result.modelUsed,
      words: result.words,
      metadata: {
        fileName: req.file.originalname,
        fileSize: req.file.size,
        fileType: req.file.mimetype,
        transcriptId: transcriptId
      }
    });

  } catch (error) {
    console.error('Transcription error:', error.message);
    
    if (filePath) {
      await cleanupFile(filePath);
    }

    res.status(500).json({
      success: false,
      error: error.message || 'An error occurred during transcription'
    });
  }
});

app.post('/api/transcribe-url', async (req, res) => {
  try {
    const { url, language } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'No audio URL provided.'
      });
    }

    try {
      new URL(url);
    } catch {
      return res.status(400).json({
        success: false,
        error: 'Invalid URL format.'
      });
    }

    if (!CONFIG.ASSEMBLYAI_API_KEY || CONFIG.ASSEMBLYAI_API_KEY === 'your_assemblyai_api_key_here') {
      return res.status(500).json({
        success: false,
        error: 'AssemblyAI API key is not configured.'
      });
    }

    console.log('Processing URL:', url);
    console.log('Language:', language || 'auto-detect');

    const transcriptId = await startTranscription(url, language);
    console.log('Transcription started, ID:', transcriptId);

    const result = await pollTranscriptionResult(transcriptId);
    console.log('Transcription completed');

    res.json({
      success: true,
      transcription: result.text,
      confidence: result.confidence,
      language: result.language,
      duration: result.duration,
      modelUsed: result.modelUsed,
      words: result.words,
      metadata: {
        audioUrl: url,
        transcriptId: transcriptId
      }
    });

  } catch (error) {
    console.error('URL transcription error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'An error occurred during transcription'
    });
  }
});

app.get('/api/transcription/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!CONFIG.ASSEMBLYAI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: 'AssemblyAI API key is not configured.'
      });
    }

    const response = await axios.get(
      `${CONFIG.ASSEMBLYAI_BASE_URL}/transcript/${id}`,
      {
        headers: {
          'authorization': CONFIG.ASSEMBLYAI_API_KEY
        }
      }
    );

    res.json({
      success: true,
      status: response.data.status,
      transcription: response.data.text || null,
      confidence: response.data.confidence,
      language: response.data.language_code,
      duration: response.data.audio_duration,
      modelUsed: response.data.speech_model_used
    });

  } catch (error) {
    console.error('Status check error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to check transcription status'
    });
  }
});

// ============================================================
// Error Handling Middleware
// ============================================================

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: `File too large. Maximum size is ${CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB.`
      });
    }
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }
  
  if (error.message?.includes('Unsupported file type')) {
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }

  next(error);
});

app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: CONFIG.NODE_ENV === 'development' ? error.message : 'Internal server error'
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

// ============================================================
// Start Server
// ============================================================
const startServer = async () => {
  const uploadDir = path.join(__dirname, 'uploads');
  try {
    await fs.mkdir(uploadDir, { recursive: true });
    console.log('Uploads directory ready');
  } catch (error) {
    console.error('Failed to create uploads directory:', error.message);
  }

  if (!CONFIG.ASSEMBLYAI_API_KEY || CONFIG.ASSEMBLYAI_API_KEY === 'your_assemblyai_api_key_here') {
    console.warn('\n⚠️  WARNING: AssemblyAI API key is not configured!');
    console.warn('   Get your free API key at: https://www.assemblyai.com/');
    console.warn('   Then add it to your .env file: ASSEMBLYAI_API_KEY=your_key_here\n');
  } else {
    console.log('✅ AssemblyAI API key configured');
  }

  app.listen(CONFIG.PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('🎤  VoiceScribe Server v1.3.0');
    console.log('='.repeat(60));
    console.log(`📡  Server running on port ${CONFIG.PORT}`);
    console.log(`🌍  Environment: ${CONFIG.NODE_ENV}`);
    console.log(`📁  Upload directory: ${uploadDir}`);
    console.log(`🔗  Health check: http://localhost:${CONFIG.PORT}/api/health`);
    console.log(`📤  Transcribe endpoint: POST http://localhost:${CONFIG.PORT}/api/transcribe`);
    console.log(`🌐  Transcribe URL endpoint: POST http://localhost:${CONFIG.PORT}/api/transcribe-url`);
    console.log(`🗣️   Supported languages: ${Object.keys(CONFIG.LANGUAGES).length}`);
    console.log('='.repeat(60) + '\n');
  });
};

startServer().catch(console.error);

module.exports = app;
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { OAuth2Client } from 'google-auth-library';
import axios from 'axios';
import { GoogleGenAI } from "@google/genai";
import multer from 'multer';
import mammoth from 'mammoth';

dotenv.config();

// Helper to get GoogleGenAI instance with latest API key
function getAI() {
  const key = process.env.API_KEY || process.env.GEMINI_API_KEY || '';
  if (!key) {
    throw new Error('Gemini API key is missing. Please configure API_KEY or GEMINI_API_KEY.');
  }
  return new GoogleGenAI({ apiKey: key });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());
  app.use(cors());

  // Configure Multer for file uploads
  const upload = multer({ storage: multer.memoryStorage() });

  // File Parsing Endpoint
  app.post('/api/parse-cv', upload.single('file'), async (req, res) => {
    const file = (req as any).file;
    if (!file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    try {
      let text = '';
      const mimetype = file.mimetype;

      if (mimetype === 'application/pdf') {
        const pdfParse = await import('pdf-parse');
        // @ts-ignore - pdf-parse has ESM/CJS export issues
        const data = await (pdfParse.default || pdfParse)(file.buffer);
        text = data.text;
      } else if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const data = await mammoth.extractRawText({ buffer: file.buffer });
        text = data.value;
      } else if (mimetype === 'text/plain') {
        text = file.buffer.toString('utf-8');
      } else {
        return res.status(400).json({ success: false, error: 'Unsupported file type' });
      }

      res.json({ success: true, text });
    } catch (error) {
      console.error('Error parsing file:', error);
      res.status(500).json({ success: false, error: 'Failed to parse file' });
    }
  });

  // Google OAuth Setup
  const oauth2Client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.APP_URL}/api/auth/google/callback`
  );

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Get Google Auth URL
  app.get('/api/auth/google/url', (req, res) => {
    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/userinfo.email',
      ],
      prompt: 'consent',
    });
    res.json({ url });
  });

  // Google Auth Callback
  app.get('/api/auth/google/callback', async (req, res) => {
    const { code } = req.query;
    try {
      const { tokens } = await oauth2Client.getToken(code as string);
      oauth2Client.setCredentials(tokens);

      // In a real app, you'd save tokens to a database and create a session
      // For this demo, we'll just set a cookie
      res.cookie('auth_token', tokens.access_token, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
      });

      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication successful. This window should close automatically.</p>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('Error during Google OAuth callback:', error);
      res.status(500).send('Authentication failed');
    }
  });

  // n8n Connection Endpoint
  app.post('/api/n8n/connect', (req, res) => {
    const { webhookUrl, apiKey } = req.body;
    // Here you would validate and save the n8n connection details
    console.log('Connecting to n8n:', { webhookUrl, apiKey });
    res.json({ success: true, message: 'n8n connected successfully' });
  });

  // In-memory storage for demo purposes
  let latestDocs = {
    cv: '',
    coverLetter: ''
  };

  // Trigger n8n for PDF generation and OpenClaw delivery
  app.post('/api/automation/trigger', async (req, res) => {
    const { cv, coverLetter, jobUrl, companyName } = req.body;
    const n8nWebhook = process.env.N8N_WEBHOOK_URL;

    if (!n8nWebhook) {
      return res.status(400).json({ success: false, error: 'n8n webhook URL not configured' });
    }

    try {
      // Send data to n8n
      const response = await axios.post(n8nWebhook, {
        cv,
        coverLetter,
        jobUrl,
        companyName,
        timestamp: new Date().toISOString()
      }, {
        headers: {
          'x-n8n-api-key': process.env.N8N_API_KEY || ''
        }
      });

      // Also update latestDocs for the Telegram/OpenClaw bridge
      latestDocs = { cv, coverLetter };

      res.json({ success: true, n8nResponse: response.data });
    } catch (error) {
      console.error('n8n trigger error:', error);
      res.status(500).json({ success: false, error: 'Failed to trigger n8n automation' });
    }
  });

  // Process Job Link
  app.post('/api/jobs/process-link', async (req, res) => {
    const { url } = req.body;
    try {
      const ai = getAI();
      // 1. Scrape Job Description using Gemini URL Context
      const scrapeResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Extract the full job description, requirements, and company name from this URL: ${url}. Provide as much detail as possible.`,
        config: {
          tools: [{ urlContext: {} }]
        }
      });

      const jobDescription = scrapeResponse.text;

      // 2. Generate Tailored Docs (Logic already in frontend, but can be done here too)
      // For this demo, we'll return the JD to the frontend to handle generation
      res.json({ success: true, jobDescription });
    } catch (error) {
      console.error('Error processing job link:', error);
      res.status(500).json({ success: false, error: 'Failed to process job link' });
    }
  });

  // Telegram Webhook
  app.post('/api/telegram/webhook', (req, res) => {
    const { message } = req.body;
    if (message && message.text === '/get_docs') {
      const chatId = message.chat.id;
      const responseText = `
📄 *Latest Tailored Documents*

*CV:*
${latestDocs.cv.substring(0, 100)}...

*Cover Letter:*
${latestDocs.coverLetter.substring(0, 100)}...

_OpenClaw is now ready to use these documents for your next application._
      `;
      
      // In a real app, you'd call the Telegram Bot API here:
      // axios.post(\`https://api.telegram.org/bot\${process.env.TELEGRAM_BOT_TOKEN}/sendMessage\`, {
      //   chat_id: chatId,
      //   text: responseText,
      //   parse_mode: 'Markdown'
      // });
      
      console.log('Telegram Command Received:', message.text);
    }
    res.sendStatus(200);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

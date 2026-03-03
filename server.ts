import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { OAuth2Client } from 'google-auth-library';
import axios from 'axios';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());
  app.use(cors());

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

  // API to save generated documents
  app.post('/api/docs/save', (req, res) => {
    const { cv, coverLetter } = req.body;
    latestDocs = { cv, coverLetter };
    res.json({ success: true });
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

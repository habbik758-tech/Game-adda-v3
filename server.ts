import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface RegistrationRecord {
  phone: string;
  ign: string;
  uid: string;
  gameName: string;
  wa: string;
  agreedToTerms: true;
  agreedToTermsAt: string;
}

const registrations = new Map<string, RegistrationRecord>();

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/auth/register', (req, res) => {
    const body = (req.body ?? {}) as {
      phone?: unknown;
      ign?: unknown;
      uid?: unknown;
      agreedToTerms?: unknown;
    };

    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const ign = typeof body.ign === 'string' ? body.ign.trim() : '';
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
    const agreedToTerms = body.agreedToTerms;

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    if (!ign || ign.length > 40 || !/^\d{8,12}$/.test(uid)) {
      return res.status(400).json({ error: 'In-Game Name aur 8 se 12 digit ka UID likhein.' });
    }

    if (agreedToTerms !== true) {
      return res.status(400).json({
        error: 'Please agree to the Terms & Conditions and Privacy Policy before creating an account.',
      });
    }

    const record: RegistrationRecord = {
      phone,
      ign,
      uid,
      gameName: ign,
      wa: phone,
      agreedToTerms: true,
      agreedToTermsAt: new Date().toISOString(),
    };

    registrations.set(phone, record);

    return res.status(200).json({
      ok: true,
      user: record,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`GAMER ADDA server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

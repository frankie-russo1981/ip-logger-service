// server.js
import express from 'express';
import pg from 'pg';

const { Pool } = pg;

const app = express();
const port = process.env.PORT || 3000;

// Connect to Supabase Postgres
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false
});

app.get('/collect', async (req, res) => {
  try {
    // Get IP from proxy headers or socket
    const forwarded = req.headers['x-forwarded-for'];
    let ip = '';

    if (typeof forwarded === 'string' && forwarded.length > 0) {
      ip = forwarded.split(',')[0].trim();
    } else if (Array.isArray(forwarded) && forwarded.length > 0) {
      ip = forwarded[0].split(',')[0].trim();
    } else {
      ip = req.socket.remoteAddress || '';
    }

    const clientId = (req.query.client || '').toString().substring(0, 200);
    const url = (req.query.u || '').toString().substring(0, 2000);
    const referrer = (req.query.r || '').toString().substring(0, 2000);
    const ua = (req.headers['user-agent'] || '').toString().substring(0, 1000);

    if (!clientId || !url) {
      return res.status(204).end();
    }

    await pool.query(
      `INSERT INTO ip_events (client_id, ip, url, referrer, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [clientId, ip, url, referrer, ua]
    );

    // 1x1 transparent GIF so it behaves like a pixel
    const img = Buffer.from(
      'R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
      'base64'
    );
    res.setHeader('Content-Type', 'image/gif');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.end(img);
  } catch (err) {
    console.error('Error logging event:', err);
    res.status(204).end(); // fail silently
  }
});

// Simple health check
app.get('/', (req, res) => {
  res.send('IP Logger OK');
});

app.listen(port, () => {
  console.log(`IP logger listening on port ${port}`);
});

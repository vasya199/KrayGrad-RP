const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { verifyFounderPassword } = require('./dist/main/founder-auth');

const PORT = 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const DIST_DIR = fs.existsSync(path.join(__dirname, 'dist', 'index.html'))
  ? path.join(__dirname, 'dist')
  : fs.existsSync(path.join(__dirname, 'dist', 'renderer', 'index.html'))
    ? path.join(__dirname, 'dist', 'renderer')
    : __dirname;
const authAttempts = new Map();
const AUTH_WINDOW_MS = 5 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 6;

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache');

  let cleanUrl = (req.url || '/').split('?')[0];
  if (cleanUrl === '/api/founder/verify' && req.method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const attempts = authAttempts.get(ip);
    if (attempts && now - attempts.startedAt > AUTH_WINDOW_MS) authAttempts.delete(ip);
    const current = authAttempts.get(ip) || { startedAt: now, count: 0 };
    if (current.count >= AUTH_MAX_ATTEMPTS) {
      res.writeHead(429, { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '300' });
      res.end(JSON.stringify({ error: 'Too many attempts' }));
      return;
    }

    let body = '';
    let oversized = false;
    req.on('data', (chunk) => {
      if (oversized) return;
      body += chunk;
      if (Buffer.byteLength(body, 'utf8') > 1024) {
        oversized = true;
        body = '';
      }
    });
    req.on('end', () => {
      if (oversized) {
        res.writeHead(413);
        res.end();
        return;
      }
      let password;
      try {
        password = JSON.parse(body).password;
      } catch {
        password = undefined;
      }
      if (verifyFounderPassword(password)) {
        authAttempts.delete(ip);
        res.writeHead(204);
        res.end();
        return;
      }
      current.count += 1;
      authAttempts.set(ip, current);
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
    });
    return;
  }
  if (cleanUrl === '/') cleanUrl = '/index.html';

  let filePath = path.join(DIST_DIR, cleanUrl);

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      const fallback = path.join(DIST_DIR, 'index.html');
      fs.readFile(fallback, (fbErr, data) => {
        if (fbErr) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('index.html не найден. Сначала запустите сборку проекта.');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(data);
      });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500);
        res.end('Server Error');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log(`==================================================`);
  console.log(`Сервер Крайград RP запущен на порту ${PORT}!`);
  console.log(`На ПК открывай:       http://localhost:${PORT}`);
  console.log(`На ТЕЛЕФОНЕ открывай: http://${localIP}:${PORT}`);
  console.log(`==================================================`);
});

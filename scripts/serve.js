const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.webmanifest': 'application/manifest+json',
};

const BLOCKED_PREFIXES = [
  'node_modules',
  'tests',
  'scripts',
  'test-results',
  'playwright-report',
  '.git',
  'package.json',
  'package-lock.json',
  'gemfile',
  'gemfile.lock',
  'playwright.config.ts',
  '_config.yml',
  'vendor',
];

function isBlockedRelativePath(relPath) {
  if (!relPath || relPath === '.') return false;
  const segments = relPath.split(/[\\/]/).filter(Boolean);
  if (segments.length === 0) return false;
  const first = segments[0].toLowerCase();
  if (BLOCKED_PREFIXES.includes(first)) return true;
  return segments.some((seg) => seg.startsWith('.'));
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Allow': 'GET, HEAD', 'X-Content-Type-Options': 'nosniff' });
    res.end('Method Not Allowed');
    return;
  }

  const urlPath = (req.url || '/').split('?')[0];
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400, { 'X-Content-Type-Options': 'nosniff' });
    res.end('Bad Request');
    return;
  }

  if (decoded.includes('\0')) {
    res.writeHead(400, { 'X-Content-Type-Options': 'nosniff' });
    res.end('Bad Request');
    return;
  }

  const rel = decoded.replace(/^\/+/, '');
  let filePath = path.resolve(ROOT, rel);
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
    res.end('Forbidden');
    return;
  }

  if (isBlockedRelativePath(path.relative(ROOT, filePath))) {
    res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
    res.end('Forbidden');
    return;
  }

  try {
    const realRoot = fs.realpathSync(ROOT);
    if (fs.existsSync(filePath)) {
      let realFile = fs.realpathSync(filePath);
      if (!realFile.startsWith(realRoot + path.sep) && realFile !== realRoot) {
        res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
        res.end('Forbidden');
        return;
      }
      if (isBlockedRelativePath(path.relative(realRoot, realFile))) {
        res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
        res.end('Forbidden');
        return;
      }
      if (fs.statSync(realFile).isDirectory()) {
        const indexPath = path.join(realFile, 'index.html');
        if (fs.existsSync(indexPath)) {
          realFile = fs.realpathSync(indexPath);
          if (!realFile.startsWith(realRoot + path.sep)) {
            res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
            res.end('Forbidden');
            return;
          }
          if (isBlockedRelativePath(path.relative(realRoot, realFile))) {
            res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
            res.end('Forbidden');
            return;
          }
        }
        filePath = realFile;
      } else {
        filePath = realFile;
      }
    }
  } catch {
    res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });
      res.end(req.method === 'HEAD' ? undefined : 'Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Serving ${ROOT} on http://127.0.0.1:${PORT}`);
});

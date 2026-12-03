import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const CMS_URL = (process.env.ESHOBE_CMS_URL || '').replace(/\/+$/, '');
const API_KEY = process.env.ESHOBE_API_KEY || '';
const REVALIDATE_SECRET = process.env.ESHOBE_REVALIDATE_SECRET || '';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
};

const CMS_PROXY_PREFIXES = [
  '/api/site',
  '/api/pages',
  '/api/posts',
  '/api/products',
  '/api/store',
  '/api/checkout',
  '/api/payments',
  '/api/media',
];

function isCmsProxyPath(pathname) {
  return CMS_PROXY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + '/')
  );
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function proxyToCms(req, res, urlObj) {
  if (!CMS_URL) {
    return sendJson(res, 503, {
      error: 'CMS_NOT_CONFIGURED',
      message: 'ESHOBE_CMS_URL is not set',
    });
  }

  const targetUrl = `${CMS_URL}${urlObj.pathname}${urlObj.search}`;
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (!v) continue;
    const lower = k.toLowerCase();
    if (lower === 'connection' || lower === 'content-length') continue;
    headers[k] = v;
  }
  if (API_KEY && !headers['authorization']) {
    headers['authorization'] = `Bearer ${API_KEY}`;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const body = chunks.length ? Buffer.concat(chunks) : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: req.method !== 'GET' && req.method !== 'HEAD' ? body : undefined,
    });

    const outHeaders = {};
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === 'transfer-encoding' || lower === 'content-encoding') return;
      outHeaders[key] = value;
    });

    res.writeHead(upstream.status, outHeaders);
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.end(buf);
  } catch (err) {
    sendJson(res, 502, {
      error: 'CMS_PROXY_ERROR',
      message: err instanceof Error ? err.message : 'Upstream request failed',
    });
  }
}

function serveStatic(req, res, urlObj) {
  let reqPath = decodeURIComponent(urlObj.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(__dirname, safePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // Support clean product URLs like /products/<slug> -> product.html
    if (reqPath.startsWith('/products/')) {
      filePath = path.join(__dirname, 'product.html');
    } else if (fs.existsSync(filePath + '.html')) {
      filePath = filePath + '.html';
    } else {
      res.writeHead(404);
      return res.end('Not Found');
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && urlObj.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      contractVersion: 1,
      cmsConfigured: Boolean(CMS_URL),
    });
  }

  if (req.method === 'POST' && urlObj.pathname === '/api/revalidate') {
    if (REVALIDATE_SECRET) {
      const provided =
        req.headers['x-eshobe-revalidate-secret'] ||
        req.headers['x-revalidate-secret'] ||
        '';
      if (provided !== REVALIDATE_SECRET) {
        return sendJson(res, 401, { error: 'INVALID_REVALIDATE_SECRET' });
      }
    }
    return sendJson(res, 200, { revalidated: true, timestamp: Date.now() });
  }

  if (isCmsProxyPath(urlObj.pathname)) {
    return proxyToCms(req, res, urlObj);
  }

  return serveStatic(req, res, urlObj);
});

server.listen(PORT, HOST, () => {
  console.log(`SAKAW theme server listening on http://${HOST}:${PORT}`);
});

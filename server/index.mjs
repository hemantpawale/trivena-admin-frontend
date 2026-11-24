/**
 * Standalone Production Server for TRIVENA
 * 
 * Runs the secure AWS DynamoDB backend API and serves the production frontend build.
 * Does not expose AWS credentials to the browser.
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleDynamoApiRequest } from '../src/server/dynamoBackend.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = process.env.PORT || 5173;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  // 1. Handle DynamoDB API Requests
  if (req.url?.startsWith('/api/dynamo')) {
    const handled = await handleDynamoApiRequest(req, res);
    if (handled) return;
  }

  // 2. Serve Static Build Files (from dist/)
  let reqPath = req.url?.split('?')[0] || '/';
  if (reqPath === '/') reqPath = '/index.html';

  let filePath = path.join(DIST_DIR, reqPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(DIST_DIR, 'index.html'); // SPA fallback
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('File Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`\n============================================================`);
  console.log(`[TRIVENA] Production Server Running on port ${PORT}`);
  console.log(`API Endpoint: http://localhost:${PORT}/api/dynamo/*`);
  console.log(`============================================================\n`);
});

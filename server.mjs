import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {cloudProxy} from './cloud-api.mjs';

const envFile=fileURLToPath(new URL('./.env',import.meta.url));
if(!process.env.OPENAI_API_KEY && typeof process.loadEnvFile==='function'){
  try{process.loadEnvFile(envFile);}
  catch(error){if(error.code!=='ENOENT')throw new Error('Could not read the project .env file.');}
}
const apiKey=process.env.OPENAI_API_KEY;
const handleCloud=cloudProxy({apiKey});
const root = fileURLToPath(new URL('./dist/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '127.0.0.1';
http.createServer({requestTimeout:30000,headersTimeout:15000,connectionsCheckingInterval:5000},async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if(await handleCloud(req,res,url))return;
    if(url.pathname==='/api/status' && req.method==='GET'){
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({enabled:Boolean(apiKey)}));return;
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
    const name = decodeURIComponent(url.pathname);
    const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
    if (!file.startsWith(path.resolve(root) + path.sep)) { res.writeHead(404).end(); return; }
    const body = await readFile(file);
    res.writeHead(200, {'Content-Type': (types[path.extname(file)] || 'application/octet-stream') + (['.html','.js','.css'].includes(path.extname(file)) ? '; charset=utf-8' : ''), 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404).end('File unavailable'); }
}).listen(port, host, () => console.log('KaamParchi listening on http://' + host + ':' + port));


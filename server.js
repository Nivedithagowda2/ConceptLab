'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;

// Read local .env values without adding a runtime dependency.
function loadEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const index = line.indexOf('=');
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}
loadEnv();
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon'
};
const rate = new Map();
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const USERS_FILE = path.join(ROOT, 'data', 'students.json');
const sessions = new Map();
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

async function readStudents() {
  try {
    const parsed = JSON.parse(await fs.promises.readFile(USERS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
async function writeStudents(users) {
  await fs.promises.mkdir(path.dirname(USERS_FILE), { recursive: true });
  const temp = USERS_FILE + '.tmp';
  await fs.promises.writeFile(temp, JSON.stringify(users, null, 2), { mode: 0o600 });
  await fs.promises.rename(temp, USERS_FILE);
}
function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(part => {
    const index = part.indexOf('=');
    if (index < 0) return ['', ''];
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }).filter(([key]) => key));
}
function cookieOptions(req, maxAge) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted;
  return `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}
function getSession(req) {
  const token = parseCookies(req.headers.cookie).conceptlab_session;
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) { sessions.delete(token); return null; }
  return { token, session };
}
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}
async function handleAuth(req, res, action) {
  const ip = req.socket.remoteAddress || 'unknown';
  if (!allowRequest(ip)) return send(res, 429, { error: 'Too many attempts. Please wait a minute and try again.' });

  if (action === 'me' && req.method === 'GET') {
    const active = getSession(req);
    if (!active) return send(res, 401, { error: 'Please log in.' });
    const users = await readStudents();
    const user = users.find(item => item.id === active.session.userId);
    if (!user) return send(res, 401, { error: 'Please log in again.' });
    return send(res, 200, { user: publicUser(user) });
  }

  if (action === 'logout' && req.method === 'POST') {
    const active = getSession(req);
    if (active) sessions.delete(active.token);
    res.setHeader('Set-Cookie', `conceptlab_session=; ${cookieOptions(req, 0)}`);
    return send(res, 200, { ok: true });
  }

  if (!['login', 'register'].includes(action) || req.method !== 'POST') {
    return send(res, 405, { error: 'Method not allowed.' });
  }
  let body;
  try { body = await readJson(req, 12 * 1024); }
  catch (error) { return send(res, error.status || 400, { error: error.message }); }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return send(res, 400, { error: 'Enter a valid email address.' });
  }
  if (password.length < 8 || password.length > 200) {
    return send(res, 400, { error: 'Password must be between 8 and 200 characters.' });
  }

  const users = await readStudents();
  let user;
  if (action === 'register') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 80) return send(res, 400, { error: 'Enter your name (up to 80 characters).' });
    if (users.some(item => item.email === email)) return send(res, 409, { error: 'An account with this email already exists. Please log in.' });
    const salt = crypto.randomBytes(16);
    const hash = await scrypt(password, salt, 64);
    user = { id: crypto.randomUUID(), name, email, salt: salt.toString('hex'), passwordHash: hash.toString('hex'), createdAt: new Date().toISOString() };
    users.push(user);
    await writeStudents(users);
  } else {
    user = users.find(item => item.email === email);
    if (!user) return send(res, 401, { error: 'Email or password is incorrect.' });
    const hash = await scrypt(password, Buffer.from(user.salt, 'hex'), 64);
    const expected = Buffer.from(user.passwordHash, 'hex');
    if (expected.length !== hash.length || !crypto.timingSafeEqual(expected, hash)) {
      return send(res, 401, { error: 'Email or password is incorrect.' });
    }
  }

  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL });
  res.setHeader('Set-Cookie', `conceptlab_session=${token}; ${cookieOptions(req, SESSION_TTL / 1000)}`);
  return send(res, 200, { user: publicUser(user) });
}


function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

function allowRequest(ip) {
  const now = Date.now();
  const entry = rate.get(ip);
  if (!entry || now - entry.start > 60_000) { rate.set(ip, { start: now, count: 1 }); return true; }
  entry.count += 1;
  return entry.count <= 30;
}

async function readJson(req, limit = 64 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request body is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }); }
}

async function handleTeacher(req, res) {
  const ip = req.socket.remoteAddress || 'unknown';
  if (!allowRequest(ip)) return send(res, 429, { error: 'Too many questions. Please wait a minute and try again.' });
  let body;
  try { body = await readJson(req); }
  catch (error) { return send(res, error.status || 400, { error: error.message }); }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) return send(res, 400, { error: 'Please enter a question.' });
  if (question.length > 3000) return send(res, 400, { error: 'Please keep your question under 3,000 characters.' });

  const apiKey = process.env.GROQ_API_KEY || '';
  if (!apiKey || apiKey.includes('paste_your')) {
    return send(res, 503, { error: 'Groq is not configured. Copy .env.example to .env, add your Groq API key, and restart the server.' });
  }

  const topic = String(body.topic || 'General learning').slice(0, 200);
  const notes = String(body.transcript || '').slice(0, 12_000);
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        temperature: 0.35,
        max_tokens: 1100,
        messages: [
          { role: 'system', content: 'You are a patient science and mathematics teacher in ConceptLab. Explain accurately in simple student-friendly language. Start with the core idea, explain step by step, give a concrete example, and end with one short check-your-understanding question. Correct misconceptions gently. Use the lesson notes when relevant.' },
          { role: 'user', content: `Lesson/topic: ${topic}\nLesson notes:\n${notes}\n\nStudent question: ${question}` }
        ]
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.error?.message || `Groq request failed (${response.status}).`;
      console.error('Groq teacher error:', message);
      return send(res, response.status === 401 ? 502 : 502, { error: response.status === 401 ? 'Groq rejected the API key. Check GROQ_API_KEY in .env.' : 'The AI teacher service is temporarily unavailable. Please try again.' });
    }
    const answer = data.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('The AI returned an empty response.');
    return send(res, 200, { answer: answer.trim() });
  } catch (error) {
    console.error('Groq teacher error:', error.message);
    return send(res, 502, { error: 'The AI teacher request failed or timed out. Please try again.' });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/auth/')) {
    const action = url.pathname.slice('/api/auth/'.length);
    return handleAuth(req, res, action);
  }
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res, 200, { ok: true, aiConfigured: Boolean(process.env.GROQ_API_KEY && !process.env.GROQ_API_KEY.includes('paste_your')) });
  }
  if (req.method === 'POST' && url.pathname === '/api/teacher') return handleTeacher(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed.' });

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { return send(res, 400, { error: 'Invalid URL path.' }); }
  if (pathname === '/') pathname = '/index.html';
  if (pathname.split('/').some(part => part.startsWith('.'))) return send(res, 404, { error: 'Not found.' });
  const file = path.resolve(ROOT, `.${pathname}`);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) return send(res, 403, { error: 'Forbidden.' });
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) return send(res, 404, { error: 'Not found.' });
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(PORT, () => console.log(`ConceptLab is running at http://localhost:${PORT}`));

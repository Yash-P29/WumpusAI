const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const sessions = new Map();

function createSession(sessionId, ws) {
  const linuxBin = path.join(__dirname, 'wumpus_agent');
  const winBin = path.join(__dirname, 'wumpus_agent.exe');

  let child;
  if (fs.existsSync(linuxBin)) {
    child = spawn(linuxBin, [], { cwd: __dirname, stdio: ['pipe', 'pipe', 'pipe'] });
  } else {
    child = spawn('wine', [winBin], { cwd: __dirname, stdio: ['pipe', 'pipe', 'pipe'] });
  }

  sessions.set(sessionId, { process: child, ws });
  setupProcessHandlers(child, sessionId, ws);
  return child;
}

function setupProcessHandlers(child, sessionId, ws) {
  let buffer = '';

  child.stdout.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop();
    const output = lines.join('\n') + (lines.length > 0 ? '\n' : '');
    if (output && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'output', data: output }));
    }
  });

  // Flush buffer every 100ms for prompts without newlines (e.g. "Choice: ")
  const flushInterval = setInterval(() => {
    if (buffer && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'output', data: buffer }));
      buffer = '';
    }
  }, 100);

  child.stderr.on('data', (data) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'error', data: data.toString() }));
    }
  });

  child.on('close', (code) => {
    clearInterval(flushInterval);
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'exit', code }));
    }
    sessions.delete(sessionId);
  });
}

wss.on('connection', (ws) => {
  const sessionId = Date.now().toString() + Math.random().toString(36).slice(2);
  ws.send(JSON.stringify({ type: 'connected', sessionId }));

  ws.on('message', (message) => {
    try {
      const msg = JSON.parse(message);
      if (msg.type === 'start') {
        if (sessions.has(sessionId)) {
          sessions.get(sessionId).process.kill();
          sessions.delete(sessionId);
        }
        createSession(sessionId, ws);
      } else if (msg.type === 'input') {
        const session = sessions.get(sessionId);
        if (session && session.process && session.process.stdin.writable) {
          session.process.stdin.write(msg.data + '\n');
        }
      } else if (msg.type === 'restart') {
        if (sessions.has(sessionId)) {
          sessions.get(sessionId).process.kill();
          sessions.delete(sessionId);
        }
        setTimeout(() => createSession(sessionId, ws), 200);
      }
    } catch (e) {
      console.error('Message error:', e);
    }
  });

  ws.on('close', () => {
    if (sessions.has(sessionId)) {
      sessions.get(sessionId).process.kill();
      sessions.delete(sessionId);
    }
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', sessions: sessions.size });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Wumpus World Backend running on http://localhost:${PORT}`);
});

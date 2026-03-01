const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8081;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const GAME_URL = 'https://horseqazaq.softcenter.pro';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.png':  'image/png',
  '.ico':  'image/x-icon',
  '.svg':  'image/svg+xml',
  '.glb':  'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin':  'application/octet-stream',
};

const indexHTML = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

// ---- Telegram Bot ----
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

function tgSend(method, body) {
  const data = JSON.stringify(body);
  const u = new URL(`${TG_API}/${method}`);
  const opts = {
    method: 'POST', hostname: u.hostname, path: u.pathname,
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
  };
  const r = https.request(opts);
  r.write(data); r.end();
}

function handleTelegramUpdate(upd) {
  if (!upd.message || !upd.message.text) return;
  const chat = upd.message.chat.id;
  const text = upd.message.text.trim();

  if (text === '/start' || text.startsWith('/start ')) {
    tgSend('sendMessage', {
      chat_id: chat,
      text: '🐎 *HorseQazaq \\- Дала Жарысы*\n\n'
        + 'Бесконечный раннер по казахской степи\\!\n\n'
        + '🏇 Мчись на коне по степи\n'
        + '💰 Собирай тенге и бонусы\n'
        + '🏔 Уклоняйся от юрт, верблюдов и орлов\n'
        + '🏆 Соревнуйся с друзьями\n\n'
        + 'Нажми *Играть* чтобы начать\\!',
      parse_mode: 'MarkdownV2',
      reply_markup: {
        keyboard: [[
          { text: '🏇 Играть', web_app: { url: GAME_URL } }
        ],[
          { text: '📢 Поделиться', switch_inline_query: 'Скачи на коне по степи в HorseQazaq!' }
        ]],
        resize_keyboard: true
      }
    });
  } else if (text === '/help') {
    tgSend('sendMessage', {
      chat_id: chat,
      text: '🎮 *Как играть в HorseQazaq:*\n\n'
        + '1\\. Свайпай влево/вправо для смены полосы\n'
        + '2\\. Свайпай вверх чтобы прыгнуть\n'
        + '3\\. Свайпай вниз чтобы пригнуться\n'
        + '4\\. Собирай тенге 💰\n'
        + '5\\. Используй бонусы: магнит, ускорение, щит, x2\n\n'
        + '🛒 В магазине можно купить новых наездников и лошадей\\!',
      parse_mode: 'MarkdownV2',
      reply_markup: {
        inline_keyboard: [[
          { text: '🏇 Играть', web_app: { url: GAME_URL } }
        ]]
      }
    });
  }
}

// ---- HTTP Server ----
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const filePath = url.pathname;

  // Health check
  if (filePath === '/health') {
    res.writeHead(200, {'Content-Type':'text/plain'});
    return res.end('ok');
  }

  // Telegram webhook
  if (filePath === '/webhook' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try {
        const upd = JSON.parse(body);
        handleTelegramUpdate(upd);
      } catch (e) {}
      res.writeHead(200); res.end('ok');
    });
    return;
  }

  // Serve index.html for root
  if (filePath === '/' || filePath === '/index.html') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache'
    });
    return res.end(indexHTML);
  }

  // Static files
  const ext = path.extname(filePath).toLowerCase();
  const safePath = path.join(__dirname, filePath);
  if (!safePath.startsWith(__dirname)) {
    res.writeHead(403); return res.end('Forbidden');
  }

  try {
    const data = fs.readFileSync(safePath);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=86400'
    });
    res.end(data);
  } catch(e) {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`HorseQazaq server running on port ${PORT}`);

  // Auto-set webhook on startup
  if (BOT_TOKEN) {
    const webhookUrl = `${GAME_URL}/webhook`;
    tgSend('setWebhook', {
      url: webhookUrl,
      allowed_updates: ['message'],
      drop_pending_updates: true
    });
    console.log(`Webhook set to ${webhookUrl}`);
  }
});

const fs = require('fs');
fs.mkdirSync('dist/renderer', { recursive: true });
for (const f of ['index.html', 'style.css', 'news.json'])
  fs.copyFileSync(`launcher/renderer/${f}`, `dist/renderer/${f}`);
for (const f of ['game.html', 'game.css'])
  fs.copyFileSync(`game/${f}`, `dist/renderer/${f}`);

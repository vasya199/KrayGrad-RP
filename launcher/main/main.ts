import { app, BrowserWindow, ipcMain } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { verifyFounderPassword } from './founder-auth';

const defaults = {
  nick: '', quality: 'medium', resolution: '1280x720', fullscreen: false,
  fps: 60, master: 80, music: 50, effects: 70,
  sens: 1, character: null as object | null,
};
const file = () => path.join(app.getPath('userData'), 'settings.json');

function load() {
  try { return { ...defaults, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; }
  catch { return { ...defaults }; }
}

ipcMain.handle('settings:load', () => {
  return load();
});
ipcMain.handle('settings:save', (_e, s) => {
  fs.writeFileSync(file(), JSON.stringify({ ...load(), ...s }, null, 2));
});
ipcMain.handle('auth:verify-founder', (_e, password: unknown) => verifyFounderPassword(password));
ipcMain.handle('news:load', () => {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, '../renderer/news.json'), 'utf8')); }
  catch { return []; }
});

let game: BrowserWindow | null = null;
function applyWindow() {
  if (!game) return;
  const s = load();
  const [w, h] = String(s.resolution).split('x').map(Number);
  game.setFullScreen(Boolean(s.fullscreen));
  if (!s.fullscreen) { game.setContentSize(w, h); game.center(); }
}
ipcMain.handle('window:apply', applyWindow);
ipcMain.handle('app:quit', () => app.exit());
ipcMain.handle('game:play', (e) => {
  if (game) return;
  const launcher = BrowserWindow.fromWebContents(e.sender)!;
  game = new BrowserWindow({
    useContentSize: true, backgroundColor: '#121a2b', autoHideMenuBar: true, title: 'Крайград RP',
    webPreferences: { preload: path.join(__dirname, '../preload/preload.js') },
  });
  applyWindow();
  game.loadFile(path.join(__dirname, '../renderer/game.html'));
  game.on('closed', () => { game = null; launcher.reload(); launcher.show(); });
  launcher.hide();
});

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1100, height: 700, minWidth: 900, minHeight: 600,
    backgroundColor: '#121a2b', autoHideMenuBar: true, title: 'Крайград RP',
    webPreferences: { preload: path.join(__dirname, '../preload/preload.js') },
  });
  win.loadFile(path.join(__dirname, '../renderer/index.html'));
});

app.on('window-all-closed', () => app.quit());

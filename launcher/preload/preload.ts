import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (s: object) => ipcRenderer.invoke('settings:save', s),
  verifyFounderPassword: (password: string) => ipcRenderer.invoke('auth:verify-founder', password),
  play: () => ipcRenderer.invoke('game:play'),
  applyWindow: () => ipcRenderer.invoke('window:apply'),
  quit: () => ipcRenderer.invoke('app:quit'),
  loadNews: () => ipcRenderer.invoke('news:load'),
});

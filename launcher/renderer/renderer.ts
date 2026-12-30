interface Window {
  api: {
    loadSettings(): Promise<Record<string, string | number | boolean>>;
    saveSettings(s: object): Promise<void>;
    play(): Promise<void>;
    loadNews(): Promise<{ date: string; title: string; text: string }[]>;
  };
}

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const ids = ['nick', 'quality', 'resolution', 'fps', 'fullscreen', 'master', 'music', 'effects'];
const nickOk = (n: string) => /^[A-Z][a-z]+_([A-Z][a-z]+|\d{4})$/.test(n);

document.querySelectorAll<HTMLButtonElement>('nav button').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('section').forEach((s) => (s.hidden = s.id !== btn.dataset.page));
  };
});

async function init() {
  const saved = await window.api.loadSettings();
  for (const id of ids) {
    const input = el<HTMLInputElement>(id);
    if (input.type === 'checkbox') input.checked = Boolean(saved[id]);
    else input.value = String(saved[id]);
    input.onchange = () => {
      if (id === 'nick' && !nickOk(input.value)) return;
      const value = input.type === 'checkbox' ? input.checked
        : input.type === 'range' || id === 'fps' ? Number(input.value) : input.value;
      window.api.saveSettings({ [id]: value });
    };
  }
  el('play').onclick = async () => {
    const nick = el<HTMLInputElement>('nick').value;
    if (!nickOk(nick)) {
      el('message').textContent = 'Ник пишется латиницей в формате Имя_Фамилия, например Ivan_Petrov.';
      return;
    }
    await window.api.saveSettings({ nick });
    el('message').textContent = '';
    await window.api.play();
  };
  for (const n of await window.api.loadNews()) {
    const item = document.createElement('article');
    for (const [tag, text] of [['time', n.date], ['h4', n.title], ['div', n.text]]) {
      const node = document.createElement(tag);
      node.textContent = text;
      item.append(node);
    }
    el('news').append(item);
  }
}
init();

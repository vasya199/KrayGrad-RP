export function createTouch(c: any) {
  const $ = (id: string) => document.getElementById(id)!;
  let on = false, wait = 0;
  const nickStore = 'kraygrad-saved-nicks';
  let savedNicks: string[] = [];
  try {
    const stored = JSON.parse(localStorage.getItem(nickStore) ?? '[]');
    if (Array.isArray(stored)) savedNicks = [...new Set(stored.filter((n): n is string => typeof n === 'string' && n !== 'Adiscc_Admin'))];
  } catch (error) {
    console.error('Не удалось загрузить сохранённые ники:', error);
  }
  if (c.getNick() && !savedNicks.includes(c.getNick())) savedNicks.push(c.getNick());

  let mapVisible = true;
  try {
    const stored = localStorage.getItem('kraygrad-map-visible');
    mapVisible = stored === null ? c.s.mapVisible !== false : stored !== 'false';
  } catch (error) {
    console.error('Не удалось загрузить настройки карты:', error);
  }
  const key = (code: string) => dispatchEvent(new KeyboardEvent('keydown', { code, key: code }));
  function updateMapControls() {
    $('radar').hidden = !mapVisible;
    $('map-toggle').setAttribute('aria-pressed', String(!mapVisible));
    $('map-toggle').setAttribute('aria-label', mapVisible ? 'Скрыть карту' : 'Показать карту');
    $('map-menu-toggle').textContent = `🗺️ ${mapVisible ? 'Скрыть' : 'Показать'} карту`;
    $('map-menu-toggle').setAttribute('aria-pressed', String(!mapVisible));
  }
  function setMapVisible(visible: boolean) {
    mapVisible = visible;
    updateMapControls();
    try {
      localStorage.setItem('kraygrad-map-visible', String(visible));
    } catch (error) {
      console.error('Не удалось сохранить настройку карты в localStorage:', error);
    }
    void c.save({ mapVisible }).catch((error: unknown) => console.error('Не удалось сохранить настройку карты:', error));
  }
  updateMapControls();
  $('map-toggle').onclick = () => setMapVisible(!mapVisible);
  $('map-menu-toggle').onclick = () => setMapVisible(!mapVisible);

  function closeNickname() {
    $('nickname-modal').hidden = true;
    $('modes').hidden = false;
  }
  function renderSavedNicks() {
    const list = $('saved-nicks');
    list.textContent = '';
    savedNicks.forEach((nick) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = nick;
      button.onclick = () => {
        ($('nickname-input') as HTMLInputElement).value = nick;
        void applyNickname(nick);
      };
      list.append(button);
    });
  }
  async function applyNickname(value: string) {
    const nick = value.trim();
    if (!/^[A-Z][a-z]+_([A-Z][a-z]+|\d{4})$/.test(nick)) {
      $('nickname-error').textContent = 'Формат ника: Ivan_Petrov или Player_1000.';
      return;
    }
    try {
      if (!savedNicks.includes(nick)) savedNicks.push(nick);
      localStorage.setItem(nickStore, JSON.stringify(savedNicks));
      await c.save({ savedNicks });
      await c.setNick(nick);
      $('nickname-error').textContent = '';
      renderSavedNicks();
      closeNickname();
    } catch (error) {
      console.error('Не удалось применить ник:', error);
      $('nickname-error').textContent = 'Не удалось сохранить ник. Попробуйте ещё раз.';
    }
  }
  $('nickname-open').onclick = () => {
    ($('nickname-input') as HTMLInputElement).value = c.getNick();
    $('nickname-error').textContent = '';
    renderSavedNicks();
    $('modes').hidden = true;
    $('nickname-modal').hidden = false;
  };
  $('nickname-save').onclick = () => void applyNickname(($('nickname-input') as HTMLInputElement).value);
  $('nickname-close').onclick = closeNickname;
  $('nickname-input').addEventListener('focus', () => $('nickname-input').scrollIntoView({ block: 'nearest' }));
  $('chat-toggle').onclick = () => {
    const chat = $('chat');
    const collapsed = chat.classList.toggle('collapsed');
    $('chat-toggle').textContent = collapsed ? '💬 Показать чат' : '💬 Свернуть чат';
    $('chat-toggle').setAttribute('aria-expanded', String(!collapsed));
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyT' && !e.repeat && !$('chatbar').hidden) $('chat').classList.remove('collapsed');
  });
  function mode(phone: boolean) {
    on = phone;
    $('touch').hidden = !phone;
    $('modes').hidden = true;
    c.st.stick = null;
    if (phone) c.s.quality = 'low';
    else for (const b of c.bots) b.hide = false;
    c.save({ control: phone ? 'phone' : 'pc' });
  }
  $('pause').onclick = () => {
    $('nickname-modal').hidden = true;
    $('modes').hidden = !$('modes').hidden;
    document.exitPointerLock();
  };
  $('mpc').onclick = () => mode(false);
  $('mph').onclick = () => mode(true);
  // джойстик на все 360 градусов
  const joy = $('joy'), dot = $('joydot');
  const move = (e: PointerEvent) => {
    const r = joy.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const len = Math.max(1, Math.hypot(x, y));
    x /= len; y /= len;
    c.st.stick = { f: -y, r: x };
    const radius = r.width * 0.32;
    dot.style.transform = `translate(calc(-50% + ${x * radius}px), calc(-50% + ${y * radius}px))`;
  };
  const stop = () => { c.st.stick = null; dot.style.transform = ''; };
  joy.onpointerdown = (e) => { joy.setPointerCapture(e.pointerId); move(e); };
  joy.onpointermove = (e) => { if (joy.hasPointerCapture(e.pointerId)) move(e); };
  joy.onpointerup = joy.onpointercancel = stop;
  // камера свайпом
  let finger: { id: number; x: number; y: number } | null = null;
  const view = $('view');
  view.style.touchAction = 'none';
  view.addEventListener('pointerdown', (e) => { if (on) finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  view.addEventListener('pointermove', (e) => { if (finger?.id !== e.pointerId) return; c.look(e.clientX - finger.x, e.clientY - finger.y); finger.x = e.clientX; finger.y = e.clientY; });
  view.addEventListener('pointerup', () => (finger = null));
  document.querySelectorAll<HTMLElement>('#touch [data-k]').forEach((b) => {
    const code = b.dataset.k!;
    b.onpointerdown = (e) => {
      e.preventDefault();
      if (code === 'Fire') return view.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
      if (code === 'Space') c.keys.add(code); else key(code);
    };
    b.onpointerup = b.onpointercancel = () => c.keys.delete(code);
  });
  if (c.s.control === 'phone' || (!c.s.control && /Android|iPhone|iPad/i.test(navigator.userAgent))) mode(true);
  function update(dt: number) {
    const p = c.player();
    if (!on || !p || (wait -= dt) > 0) return;
    wait = 0.5;
    // на телефоне рисуем только 45 ближайших ботов
    [...c.bots].sort((a, b) => a.g.position.distanceTo(p.position) - b.g.position.distanceTo(p.position)).forEach((b, i) => (b.hide = i >= 45));
  }
  return { update };
}

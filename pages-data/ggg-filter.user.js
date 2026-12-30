// ==UserScript==
// @name         let_me_in: обновление фильтра на GGG
// @namespace    https://thisviolethydra.github.io/let_me_in_filter/
// @version      1.0.0
// @description  Пока открыт pathofexile2.com, заливает свежий опубликованный фильтр из вашего входа.
// @match        https://pathofexile2.com/*
// @grant        GM_xmlhttpRequest
// @connect      thisviolethydra.github.io
// @connect      api.github.com
// @noframes
// @updateURL    https://thisviolethydra.github.io/let_me_in_filter/ggg-filter.user.js
// @downloadURL  https://thisviolethydra.github.io/let_me_in_filter/ggg-filter.user.js
// ==/UserScript==

// Использует внутреннее API сайта GGG: оно не документировано и может измениться без предупреждения.
// Ключи никуда не отправляются: берётся только готовый вход этой вкладки, продлевает его сам сайт.
(() => {
  const filterUrl = '/internal-api/item-filters/3r6EYvIX';
  const published = 'https://thisviolethydra.github.io/let_me_in_filter/let_me_in.filter';
  const runs = 'https://api.github.com/repos/thisVioletHydra/let_me_in_filter/actions/workflows/static.yml/runs?status=success&per_page=1';
  const minute = 60_000;
  const checkKey = 'let-me-in:checked';
  const reloadKey = 'let-me-in:reloaded';

  // Первая строка и время снимка рынка меняются без изменений в самих правилах.
  const rules = (text) => text.replaceAll('\r', '').split('\n').slice(1).filter((line) => !line.startsWith('# League')).join('\n').trim();

  const remote = (url) => new Promise((resolve, reject) => {
    GM_xmlhttpRequest({
      url,
      timeout: minute,
      onload: (response) => response.status === 200 ? resolve(response.responseText) : reject(new Error(`${new URL(url).host}: HTTP ${response.status}`)),
      onerror: () => reject(new Error(`${new URL(url).host}: нет связи`)),
      ontimeout: () => reject(new Error(`${new URL(url).host}: нет ответа`)),
    });
  });

  // null, если входа нет или он истёк.
  function accessToken() {
    try {
      const token = localStorage.getItem('__POESESSION');
      const { exp } = JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')));

      return exp * 1000 > Date.now() + minute ? token : null;
    } catch {
      return null;
    }
  }

  function notify(text) {
    const box = document.createElement('div');
    box.textContent = `let_me_in: ${text}`;
    box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:360px;padding:10px 14px;background:#161616;color:#eee;border:1px solid #555;border-radius:6px;font:14px sans-serif;cursor:pointer';
    box.addEventListener('click', () => box.remove());
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 15_000);
  }

  async function api(token, options = {}) {
    const response = await fetch(filterUrl, {
      ...options,
      headers: { authorization: `DPoP ${token}`, accept: 'application/json', 'x-requested-with': 'XMLHttpRequest', ...options.headers },
    });
    if (!response.ok) throw new Error(`GGG: HTTP ${response.status}`);

    return { status: response.status, body: await response.json() };
  }

  async function update() {
    const token = accessToken();
    if (token === null) {
      // Сайт сам продлевает вход при загрузке страницы. Перезагружаем только фоновую вкладку и не чаще раза в 30 минут.
      const last = Number(localStorage.getItem(reloadKey));
      if (document.hidden && localStorage.getItem('__POEREFRESH') && Date.now() - last > 30 * minute) {
        localStorage.setItem(reloadKey, String(Date.now()));
        location.reload();
      }

      return;
    }

    // Одна проверка на все вкладки раз в 10 минут.
    if (Date.now() - Number(localStorage.getItem(checkKey)) < 10 * minute) return;

    localStorage.setItem(checkKey, String(Date.now()));

    const fresh = await remote(`${published}?x=${Date.now()}`);
    if (!fresh.startsWith('# let_me_in_filter')) throw new Error('Не удалось скачать фильтр с сайта.');

    const { body: current } = await api(token);
    if (rules(current.filter) === rules(fresh)) return;

    const [run] = JSON.parse(await remote(runs)).workflow_runs;
    const date = new Date(run.head_commit.timestamp);
    const pad = (value) => String(value).padStart(2, '0');
    const version = `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}-${run.head_sha.slice(0, 7)}`;
    const { status } = await api(token, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ filter_name: current.filter_name, description: current.description, filter: fresh, realm: current.realm, version, public: current.public, type: current.type, should_validate: true }),
    });
    // Ответ 200 ещё ничего не значит: перечитываем фильтр.
    const { body: saved } = await api(token);
    if (saved.version !== version || rules(saved.filter) !== rules(fresh)) throw new Error(`GGG ответил ${status}, но фильтр не обновился. Повторю через 10 минут.`);

    notify(`фильтр обновлён до ${version}`);
  }

  async function tick() {
    try {
      await update();
    } catch (error) {
      console.warn('let_me_in:', error);
      notify(error.message);
    }
  }

  // Даём сайту сначала самому продлить вход.
  setTimeout(tick, 15_000);
  setInterval(tick, minute);
})();

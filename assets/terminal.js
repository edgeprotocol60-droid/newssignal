(() => {
  const routes = {
    home: ['Home', 'Session overview', 'Open a workspace or check the latest market quotes.'],
    chart: ['Chart', 'Price workspace', 'Review price action, trend and the selected market’s rule-based setup.'],
    signals: ['Signals', 'Setup monitor', 'Compare directional setups and longer-term trends across markets.'],
    calendar: ['Calendar', 'Macro releases', 'Track high-impact releases and conditional reactions in SAST.'],
    news: ['News', 'Headline monitor', 'Read recent market headlines and check which feeds are available.'],
    cot: ['COT', 'Positioning', 'Review weekly commitments of traders and positioning extremes.'],
    prediction: ['AI Prediction', 'Scenario desk', 'Compare rule-based scenarios across time horizons.'],
    analysis: ['Analysis', 'Decision desk', 'Inspect rule agreement, market structure, positioning and risk.'],
    markets: ['Markets', 'Cross-market view', 'Compare currency strength and interpret the selected symbol.'],
    strategy: ['Strategy', 'Research desk', 'Review strategy availability and open the existing risk and journal tools.'],
    account: ['Account', 'Terminal access', 'Manage your session and browser alerts.'],
  };
  const primary = ['home', 'chart', 'signals', 'calendar'];
  const icons = ['house', 'chart-candlestick', 'activity', 'calendar-days', 'ellipsis'];
  const panel = {};
  const shell = document.getElementById('terminal-shell');
  const symbol = document.getElementById('terminal-symbol');
  const mobileNav = document.createElement('nav');
  const more = document.createElement('dialog');
  const timers = new Map();
  const pending = new Set();
  let current;
  let deskLoaded = false;
  const title = key => routes[key][0];
  const risk = 'Decision aid, not financial advice. Trading carries risk.';
  const agreement = 'Confluence measures rule agreement, not the probability of winning.';
  const session = () => document.body.classList.contains('ns-signed-in');
  const card = id => document.getElementById(id).closest('.bg-slate-900');
  const navLink = (key, icon) => `<a href="#${key}" data-route="${key}">${icon ? `<img alt="" width="17" height="17" src="https://cdn.jsdelivr.net/npm/lucide-static@1.44.0/icons/${icon}.svg">` : ''}<span>${title(key)}</span></a>`;
  const notice = (heading, desc, extra = '') => `<section class="ns-notice"><h2>${heading}</h2><p>${desc}</p>${extra}</section>`;
  const link = (key, label = title(key)) => `<a class="ns-action" href="#${key}">${label}<span aria-hidden="true">↗</span></a>`;

  for (const [index, [key, [label, eyebrow, desc]]] of Object.entries(routes).entries()) {
    const existing = {cot: 'cotMain', prediction: 'aiMain', analysis: 'analysisMain'}[key];
    const page = document.getElementById(existing) || document.createElement('main');
    page.classList.remove('hidden');
    page.classList.add('ns-page');
    page.hidden = true;
    page.dataset.page = key;
    page.insertAdjacentHTML('afterbegin', `<div class="ns-page-head"><p><span>${String(index + 1).padStart(2, '0')}</span> ${eyebrow}</p><h1 tabindex="-1">${label}</h1><div>${desc}</div></div>`);
    panel[key] = page;
    shell.append(page);
  }

  panel.home.insertAdjacentHTML('beforeend', `<div class="ns-home-grid"><div id="ns-home-market"></div><section class="ns-notice ns-launch"><h2>Open a workspace</h2><p>Read price action, check macro risk, or go deeper into the current setup.</p><div>${['chart', 'signals', 'calendar', 'analysis'].map(key => link(key)).join('')}</div></section></div>`);
  document.getElementById('ns-home-market').append(document.getElementById('assetList').closest('aside'));
  panel.chart.insertAdjacentHTML('beforeend', '<div class="ns-chart-grid"><div id="ns-chart-price"></div><div id="ns-chart-side" class="ns-stack"></div></div>');
  document.getElementById('ns-chart-price').append(card('mainChart'));
  document.getElementById('ns-chart-side').append(card('sigSym'), card('trendSym'));
  panel.signals.insertAdjacentHTML('beforeend', `<div class="ns-stack">${notice('USD bias', 'Unavailable until fresh DXY trend data loads.', '<p id="ns-usd-basis">The current read uses DXY trend only.</p>')}<div id="ns-signal-boards" class="ns-work-grid"></div>${notice('Pair strength gaps', 'Unavailable until the eight-currency strength engine is enabled.')}</div>`);
  document.getElementById('ns-signal-boards').append(card('signalBoard'), card('trendBoard'));
  document.getElementById('ns-signal-boards').addEventListener('click', event => {
    if (event.target.closest('[data-sym]')) location.hash = 'chart';
  });
  panel.calendar.append(card('eventList'));
  panel.news.append(card('newsFeed'));
  panel.markets.insertAdjacentHTML('beforeend', '<div id="ns-market-panels" class="ns-work-grid"></div>');
  document.getElementById('ns-market-panels').append(card('curBoard'), card('interpSym'));
  panel.strategy.insertAdjacentHTML('beforeend', `<div class="ns-work-grid">${notice('PBD backtest', 'Unavailable. The strategy engine and backtest are not enabled.')}${notice('Official track record', 'Unavailable. Forward setup recording is not enabled.')}${notice('Risk settings and trade journal', 'Position-sizing inputs, risk settings and your existing journal are in the Analysis desk.', link('analysis', 'Open Analysis'))}</div>`);
  panel.account.insertAdjacentHTML('beforeend', `<div class="ns-work-grid">${notice('Plan and subscription', 'Unavailable. This terminal does not yet have access to plan status or a billing portal.', '<button class="ns-action" type="button" disabled>Manage subscription</button>')}${notice('Event alerts', '<span id="ns-alert-status">Checking notification support…</span>', '<button class="ns-action" id="ns-enable-alerts" type="button">Enable browser alerts</button>')}${notice('Your session', 'End your current session on this device.', '<button class="ns-action" id="ns-logout" type="button">Sign out</button><p id="ns-account-status" role="status"></p>')}</div>`);
  for (const key of ['signals', 'chart', 'prediction', 'analysis', 'markets', 'cot', 'strategy']) {
    panel[key].insertAdjacentHTML('beforeend', `<p class="ns-card-note ns-panel-risk">${risk}${['signals', 'prediction', 'analysis'].includes(key) ? ` ${agreement}` : ''}</p>`);
  }
  shell.insertAdjacentHTML('beforeend', `<footer class="ns-footer"><strong>NEWS<span>SIGNAL</span></strong><span>${risk}</span></footer>`);

  document.getElementById('terminal-nav').innerHTML = Object.keys(routes).map(key => navLink(key)).join('');
  symbol.innerHTML = ASSETS.map(asset => `<option>${asset.sym}</option>`).join('');
  symbol.value = state.selected;
  symbol.addEventListener('change', () => selectAsset(symbol.value));
  mobileNav.className = 'ns-mobile-nav';
  mobileNav.setAttribute('aria-label', 'Terminal mobile');
  mobileNav.innerHTML = primary.map((key, index) => navLink(key, icons[index])).join('') + `<button type="button" aria-haspopup="dialog" aria-controls="ns-more"><img src="https://cdn.jsdelivr.net/npm/lucide-static@1.44.0/icons/${icons.at(-1)}.svg" alt="" width="17" height="17">More</button>`;
  more.id = 'ns-more';
  more.className = 'ns-more';
  more.setAttribute('aria-labelledby', 'ns-more-title');
  more.innerHTML = `<div class="ns-more-body"><div class="ns-more-head"><h2 id="ns-more-title">More workspaces</h2><form method="dialog"><button type="submit" aria-label="Close more workspaces">✕</button></form></div><nav aria-label="More workspaces">${Object.keys(routes).filter(key => !primary.includes(key)).map(key => navLink(key)).join('')}</nav></div>`;
  shell.append(mobileNav, more);
  const moreButton = mobileNav.querySelector('button');
  moreButton.addEventListener('click', () => more.showModal());
  more.addEventListener('click', event => {
    if (event.target === more || event.target.closest('a')) more.close();
  });
  matchMedia('(min-width: 901px)').addEventListener('change', event => {
    if (event.matches && more.open) more.close();
  });

  const syncAlerts = () => {
    document.getElementById('ns-alert-status').textContent = !NOTIF_CFG.supported ? 'Unavailable in this browser.' : NOTIF_CFG.enabled ? 'Enabled while this terminal is open and visible.' : Notification.permission === 'denied' ? 'Blocked by browser settings.' : 'Not enabled in this session.';
  };
  const turnOnAlerts = async () => { await enableNotifications(); syncAlerts(); syncTasks(); };
  document.getElementById('ns-enable-alerts').addEventListener('click', turnOnAlerts);
  document.addEventListener('ns-alerts-change', () => { syncAlerts(); syncTasks(); });
  document.getElementById('ns-logout').addEventListener('click', () => document.dispatchEvent(new Event('ns-sign-out')));
  document.addEventListener('ns-symbol-change', () => {
    symbol.value = state.selected;
    if (current === 'prediction') window.nsPredictionRender();
  });

  function renderUsd() {
    const trend = state.trends.DXY;
    const bias = trend.live ? biasOf(trend).label : null;
    const block = document.getElementById('ns-usd-basis');
    block.previousElementSibling.textContent = bias ? `DXY trend read: ${bias}` : 'Unavailable until verified DXY trend data loads.';
  }

  const marketPages = ['home', 'chart', 'signals', 'markets', 'prediction', 'analysis'];
  const setupPages = ['chart', 'signals', 'analysis', 'markets'];
  const analysisPages = ['chart', 'signals', 'analysis'];
  const calendarPages = ['calendar', ...setupPages];
  const renderMarkets = () => { if (current === 'markets') { renderCurrency(); renderInterp(); } };
  const tasks = {
    clock: [Object.keys(routes), () => { updateClock(); if (marketPages.includes(current)) ASSETS.forEach(asset => updateAssetRow(asset.sym)); }, 1000],
    stream: [marketPages, () => window.analysisConnect(), 0, () => window.nsStreamStop()],
    quotes: [marketPages, async () => { await refreshHalf(); renderMarkets(); }, 3000],
    trends: [marketPages.filter(key => key !== 'home'), async () => { await refreshAllTrends(); renderUsd(); renderMarkets(); if (current === 'prediction') window.nsPredictionRender(); }, 120000],
    chart: [['chart'], () => ensureChartData(state.selected, state.chartTf), 45000],
    setups: [setupPages, refreshSignals, 60000],
    news: [['news', ...setupPages], refreshNews, 20000],
    calendar: [calendarPages, loadCalendar, 60000],
    countdown: [calendarPages, renderEventCountdown, 1000],
    cot: [['cot', 'analysis', 'markets'], async () => { await loadCot(); renderMarkets(); }, 6 * 3600000],
    analysis: [analysisPages, () => window.nsAnalysisPoll(), 60000],
    analysisTick: [analysisPages, () => window.nsAnalysisTick(), 1000],
    desk: [analysisPages, async () => { if (!deskLoaded) deskLoaded = await window.nsDeskLoad(); }, 60000],
    prediction: [['prediction'], () => window.nsPredictionPoll(), 30000],
  };
  window.nsTaskActive = name => session() && !document.hidden && Boolean(current) &&
    (tasks[name][0].includes(current) || (NOTIF_CFG.enabled && (name === 'calendar' || name === 'countdown')));

  function syncTasks() {
    for (const [name, [, run, period, stop]] of Object.entries(tasks)) {
      if (!window.nsTaskActive(name)) {
        if (timers.has(name)) { clearInterval(timers.get(name)); timers.delete(name); stop?.(); }
      } else if (!timers.has(name)) {
        const tick = async () => {
          if (pending.has(name) || !window.nsTaskActive(name)) return;
          pending.add(name);
          try { await run(); } catch (error) { console.warn(`Terminal task unavailable: ${name}`, error.name); }
          finally { pending.delete(name); }
        };
        timers.set(name, period ? setInterval(tick, period) : null);
        void tick();
      }
    }
  }

  function route(focus = false) {
    shell.hidden = !session();
    if (!session()) { if (more.open) more.close(); syncTasks(); return; }
    const hash = location.hash.slice(1);
    let saved;
    try { saved = localStorage.getItem('newssignal.active-tab'); } catch {}
    const next = Object.hasOwn(routes, hash) ? hash : !hash && Object.hasOwn(routes, saved) ? saved : 'home';
    if (hash !== next) history.replaceState(history.state, '', `#${next}`);
    if (next !== current || focus) {
      current = next;
      shell.dataset.route = current;
      for (const [key, page] of Object.entries(panel)) page.hidden = key !== current;
      for (const anchor of shell.querySelectorAll('[data-route]')) {
        if (anchor.dataset.route === current) anchor.setAttribute('aria-current', 'page');
        else anchor.removeAttribute('aria-current');
      }
      moreButton.classList.toggle('ns-is-current', !primary.includes(current));
      try { localStorage.setItem('newssignal.active-tab', current); } catch {}
      window.nsAnalysisView(current === 'analysis');
      if (current === 'cot') renderCot();
      if (current === 'prediction') window.nsPredictionRender();
      if (current === 'account') syncAlerts();
      if (current === 'signals') renderUsd();
      renderMarkets();
      if (focus) { window.scrollTo(0, 0); panel[current].querySelector('h1').focus({preventScroll: true}); }
    }
    syncTasks();
  }

  window.addEventListener('hashchange', () => route(true));
  document.addEventListener('visibilitychange', syncTasks);
  document.addEventListener('ns-session-change', () => route());
  route();
})();

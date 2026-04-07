// ============================================================
//  NeuralTrade Pro — app.js
//  All application logic, state, functions
//  Depends on: data.js (loaded first in index.html)
// ============================================================

// ── APP STATE ─────────────────────────────────────────────────
let appState = { user: null, wallet: 100000, portfolio: [] };
let curStock = 'RELIANCE';
let mainChartInst = null, portChartInst = null, miniChartInsts = {}, simChartInst = null;
let bmType = 'buy', bmOrderType = 'market', bmCurrentSym = 'RELIANCE';
let stocksSortCol = null, stocksSortAsc = true, stocksSegment = 'all', stocksSearch = '';
let screenerSortCol = null, screenerSortAsc = true;
let filterState = {
  sortBy:'', sector:[], signal:[], priceMin:0, priceMax:15000,
  rsiMin:0, rsiMax:100, confMin:0, chgFilter:[],
  sw52High:false, swHighVol:false, swHighConf:false, swDividend:false
};
let botRunning = false, botInterval = null, botTrades = 0, botPnl = 0, botWins = 0;
let selectedStrat = 'momentum';
let lang = 'en';
let notifications = [
  { type:'buy-n',  ico:'📈', title:'AI Buy Signal: RELIANCE',  sub:'Strong upward momentum detected',       time:'2 min ago'  },
  { type:'warn-n', ico:'⚠️', title:'Risk Alert: WIPRO',        sub:'RSI overbought — consider exiting',     time:'8 min ago'  },
  { type:'info-n', ico:'🌡', title:'Market Mood: Bullish',     sub:'60% positive sentiment today',          time:'15 min ago' },
  { type:'sell-n', ico:'📉', title:'Stop Loss: IRFC',          sub:'Price fell below support ₹215',         time:'32 min ago' },
];
let atN = 24386, atSe = 80104;

// ── LANGUAGE ──────────────────────────────────────────────────
function setLang(l) {
  lang = l;
  document.getElementById('lbEn').classList.toggle('active', l === 'en');
  document.getElementById('lbTa').classList.toggle('active', l === 'ta');
  document.getElementById('aiLangSub').textContent = LANG_MAP[l].chatSub;
  document.getElementById('chatInp').placeholder   = LANG_MAP[l].chatPlh;
  buildQChips();
}

// ── AUTH STORAGE ──────────────────────────────────────────────
function getUsers()    { try { return JSON.parse(localStorage.getItem('nt_users') || '[]'); } catch { return []; } }
function saveUsers(u)  { localStorage.setItem('nt_users', JSON.stringify(u)); }
function getSession()  { try { return JSON.parse(localStorage.getItem('nt_sess')); } catch { return null; } }
function saveSession(u){ localStorage.setItem('nt_sess', JSON.stringify(u)); }
function clearSession(){ localStorage.removeItem('nt_sess'); }
function saveUserData(){ if (!appState.user) return; localStorage.setItem('nt_data_' + appState.user.id, JSON.stringify({ wallet: appState.wallet, portfolio: appState.portfolio })); }

// ── AUTH UI ───────────────────────────────────────────────────
function swAuthTab(t) {
  document.getElementById('loginF').style.display   = t === 'l' ? 'block' : 'none';
  document.getElementById('signupF').style.display  = t === 's' ? 'block' : 'none';
  document.getElementById('lTabBtn').classList.toggle('active', t === 'l');
  document.getElementById('sTabBtn').classList.toggle('active', t === 's');
}

function togEye(id, btn) {
  const i = document.getElementById(id);
  i.type = i.type === 'password' ? 'text' : 'password';
  btn.textContent = i.type === 'password' ? '👁' : '🙈';
}

function checkPwStr(pw) {
  const el = document.getElementById('pwStr');
  el.classList.toggle('show', pw.length > 0);
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  ['pb1','pb2','pb3','pb4'].forEach((b,i) => {
    document.getElementById(b).className = 'pw-bar' + (i < s ? ' ' + (['w','f','s','s'][s-1]) : '');
  });
  document.getElementById('pwLbl').textContent = ['WEAK','FAIR','GOOD','STRONG'][s-1] || 'WEAK';
}

function showAuthErr(t, m) {
  const e = document.getElementById(t + 'Err');
  document.getElementById(t + 'ErrMsg').textContent = m;
  e.classList.add('show');
  setTimeout(() => e.classList.remove('show'), 4000);
}

function setBtnLoading(t, on) {
  document.getElementById(t + 'Btn').disabled = on;
  document.getElementById(t + 'Spin').classList.toggle('show', on);
  document.getElementById(t + 'BtnTxt').style.opacity = on ? 0 : 1;
}

function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass  = document.getElementById('loginPass').value;
  if (!email || !pass) { showAuthErr('login', 'Please fill in all fields.'); return; }
  setBtnLoading('login', true);
  setTimeout(() => {
    const u = getUsers().find(u => u.email === email && u.pass === pass);
    if (!u) { setBtnLoading('login', false); showAuthErr('login', 'Invalid email or password.'); return; }
    loginSuccess(u); setBtnLoading('login', false);
  }, 800);
}

function doSignup() {
  const name  = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const pass  = document.getElementById('signupPass').value;
  const conf  = document.getElementById('signupConf').value;
  if (!name || !email || !pass)  { showAuthErr('signup', 'Please fill in all fields.'); return; }
  if (!/\S+@\S+\.\S+/.test(email)) { showAuthErr('signup', 'Invalid email address.'); return; }
  if (pass.length < 8)            { showAuthErr('signup', 'Password must be at least 8 characters.'); return; }
  if (pass !== conf)              { showAuthErr('signup', 'Passwords do not match.'); return; }
  if (!document.getElementById('termsChk').classList.contains('on')) { showAuthErr('signup', 'Please accept Terms of Service.'); return; }
  setBtnLoading('signup', true);
  setTimeout(() => {
    const users = getUsers();
    if (users.find(u => u.email === email)) { setBtnLoading('signup', false); showAuthErr('signup', 'Email already registered.'); return; }
    const u = { id: Date.now(), name, email, pass, createdAt: new Date().toISOString() };
    users.push(u); saveUsers(users); loginSuccess(u); setBtnLoading('signup', false);
  }, 900);
}

function demoLogin() {
  loginSuccess({ id: 999, name: 'Demo User', email: 'demo@neuraltrade.in', createdAt: new Date().toISOString() });
}

function loginSuccess(user) {
  appState.user = user;
  const saved = JSON.parse(localStorage.getItem('nt_data_' + user.id) || '{}');
  appState.wallet    = saved.wallet    ?? 100000;
  appState.portfolio = saved.portfolio ?? [];
  saveSession(user);
  document.getElementById('authPage').classList.add('hidden');
  document.getElementById('appPage').classList.add('show');
  initApp();
  showToast('Welcome, ' + user.name.split(' ')[0] + '! 🎉', 'success');
}

function doLogout() {
  saveUserData(); clearSession();
  appState.user = null; appState.portfolio = []; appState.wallet = 100000;
  document.getElementById('appPage').classList.remove('show');
  document.getElementById('authPage').classList.remove('hidden');
  showToast('Logged out.', 'info');
}

// ── INIT APP ──────────────────────────────────────────────────
function initApp() {
  const u   = appState.user;
  const ini = u.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  ['topAvatar','dashAvatar','sbAv'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = ini; });
  document.getElementById('topUname').textContent    = u.name.split(' ')[0];
  document.getElementById('sbName').textContent      = u.name;
  document.getElementById('dashWelcome').textContent = 'Welcome back, ' + u.name.split(' ')[0] + '!';
  document.getElementById('dashEmail').textContent   = u.email + ' · ● Session Active';
  updateDashStats(); renderDashOverview(); renderAllStocks(); renderPortfolio();
  buildMainChart(curStock); renderMiniCharts(); initChat(); buildQChips(); buildStrats(); buildSimStocks();
  renderNotifs(); renderNewsAI(); renderPatterns(); renderAlerts();
  updateRiskMeter(); updateMoodDetector(); renderHealth(); renderAdmin();
  updateRange('price'); updateRange('rsi'); updateConfRange();
  updateClock(); setInterval(updateClock, 1000);
  setInterval(simulatePrices, 2500);
}

function updateClock() {
  const e = document.getElementById('appClock');
  if (e) e.textContent = new Date().toLocaleTimeString('en-IN', { hour12:false, hour:'2-digit', minute:'2-digit', second:'2-digit' }) + ' IST';
}

// ── SIDEBAR ───────────────────────────────────────────────────
let sbCollapsed = false;
function togSidebar() {
  sbCollapsed = !sbCollapsed;
  document.getElementById('sidebar').classList.toggle('col', sbCollapsed);
  document.getElementById('sbTog').textContent = sbCollapsed ? '›' : '‹';
}

// ── NAVIGATION ────────────────────────────────────────────────
function goPage(id, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sb-item').forEach(i => i.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  if (el) el.classList.add('active');
  if (id === 'portfolio')  renderPortfolio();
  if (id === 'allstocks')  renderAllStocks();
  if (id === 'dashboard')  { updateDashStats(); renderDashOverview(); updateRiskMeter(); updateMoodDetector(); }
  if (id === 'newsai')     renderNewsAI();
  if (id === 'health')     renderHealth();
  if (id === 'admin')      renderAdmin();
  if (id === 'patterns')   renderPatterns();
  if (id === 'alerts')     renderAlerts();
  if (id === 'markets')    updateMarketHeader(curStock);
}

// ── LIVE PRICE SIMULATION ─────────────────────────────────────
function simulatePrices() {
  ALL_STOCKS.forEach(s => {
    const d  = (Math.random() - 0.499) * s.price * 0.003;
    s.price  = Math.max(1, +(s.price + d).toFixed(2));
    s.chg    = +(s.chg + d * 0.1).toFixed(2);
    s.chgPct = +((s.chg / (s.price - s.chg)) * 100).toFixed(2);
  });
  const n = 24386 + (Math.random() - 0.5) * 30 | 0;
  ['tNifty','atNifty'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = n.toLocaleString('en-IN'); });
  const r = ALL_STOCKS[0], inf = ALL_STOCKS[3];
  const eR = document.getElementById('atRel');   if (eR)  eR.textContent  = '₹' + r.price.toFixed(0);
  const eI = document.getElementById('atInfy');  if (eI)  eI.textContent  = '₹' + inf.price.toFixed(0);
  if (document.getElementById('page-markets').classList.contains('active'))   updateMarketHeader(curStock);
  if (document.getElementById('page-allstocks').classList.contains('active')) renderAllStocks();
  if (document.getElementById('page-dashboard').classList.contains('active')) { updateDashStats(); renderDashOverview(); }
  if (document.getElementById('page-portfolio').classList.contains('active')) renderPortfolio();
  updateBuyModalPrice();
}

// ── DASHBOARD ─────────────────────────────────────────────────
function updateDashStats() {
  document.getElementById('dsBalance').textContent  = '₹' + Math.floor(appState.wallet).toLocaleString('en-IN');
  document.getElementById('dsHoldings').textContent = appState.portfolio.length;
  let inv = 0, cur = 0;
  appState.portfolio.forEach(h => {
    const s = ALL_STOCKS.find(x => x.sym === h.sym); if (!s) return;
    inv += h.avgCost * h.qty; cur += s.price * h.qty;
  });
  const pnl = cur - inv, pp = inv > 0 ? (pnl / inv * 100).toFixed(2) : 0;
  document.getElementById('dashPortfolioVal').textContent = '₹' + Math.floor(cur).toLocaleString('en-IN');
  const pd = document.getElementById('dashPnl');
  pd.textContent  = 'P&L: ' + (pnl >= 0 ? '+' : '') + '₹' + Math.floor(Math.abs(pnl)).toLocaleString('en-IN') + ' (' + (pnl >= 0 ? '+' : '') + pp + '%)';
  pd.style.color  = pnl >= 0 ? 'var(--green)' : 'var(--red)';
  const tg = [...ALL_STOCKS].sort((a, b) => b.chgPct - a.chgPct)[0];
  document.getElementById('dsTopGainer').textContent = tg.sym;
  updateRiskMeter(); updateMoodDetector(); updateHealthScoreCalc();
}

function renderDashOverview() {
  const top8 = [...ALL_STOCKS].sort((a, b) => Math.abs(b.chgPct) - Math.abs(a.chgPct)).slice(0, 8);
  document.getElementById('dashOverviewBody').innerHTML = top8.map(s => {
    const up = s.chgPct >= 0, sig = s.signal.includes('BUY') ? 'b' : s.signal.includes('SELL') ? 's' : 'h';
    return `<tr onclick="selectStockAndGo('${s.sym}')">
      <td><div class="sym-c"><div class="sym">${s.sym}</div><div class="snm">${s.name}</div></div></td>
      <td style="font-family:'JetBrains Mono',monospace">₹${s.price.toLocaleString('en-IN')}</td>
      <td class="${up?'up':'dn'}" style="font-family:'JetBrains Mono',monospace">${up?'+':''}${s.chgPct.toFixed(2)}%</td>
      <td><span class="sig ${sig}">${s.signal.replace('STRONG ','S.')}</span></td>
      <td style="font-family:'JetBrains Mono',monospace;color:${s.rsi>70?'var(--red)':s.rsi<30?'var(--green)':'var(--text2)'}">${s.rsi}</td>
      <td><button class="ab bb" onclick="event.stopPropagation();openBuyModal('${s.sym}')">Buy</button></td>
    </tr>`;
  }).join('');
}

function selectStockAndGo(sym) {
  curStock = sym;
  goPage('markets', document.querySelector('.sb-item:nth-child(2)'));
}

// ── ALL STOCKS TABLE ──────────────────────────────────────────
function renderAllStocks() {
  let data = [...ALL_STOCKS];
  if (stocksSegment === 'gainers') data = data.filter(s => s.chgPct > 0);
  else if (stocksSegment === 'losers') data = data.filter(s => s.chgPct < 0);
  else if (stocksSegment === 'buy')    data = data.filter(s => s.signal.includes('BUY'));
  if (stocksSearch) data = data.filter(s =>
    s.sym.includes(stocksSearch.toUpperCase()) ||
    s.name.toLowerCase().includes(stocksSearch.toLowerCase()) ||
    s.sector.toLowerCase().includes(stocksSearch.toLowerCase())
  );
  if (stocksSortCol) data.sort((a, b) => {
    let av = stocksSortCol === 'sym' ? a.sym : a[stocksSortCol];
    let bv = stocksSortCol === 'sym' ? b.sym : b[stocksSortCol];
    return typeof av === 'string' ? (stocksSortAsc ? av.localeCompare(bv) : bv.localeCompare(av)) : (stocksSortAsc ? av - bv : bv - av);
  });
  document.getElementById('stocksCount').textContent = data.length + ' stocks';
  document.getElementById('allStocksBody').innerHTML = data.map(s => {
    const up = s.chgPct >= 0, sig = s.signal.includes('BUY') ? 'b' : s.signal.includes('SELL') ? 's' : 'h';
    return `<tr onclick="selectStockAndGo('${s.sym}')">
      <td><div class="sym-c"><div class="sym">${s.sym}</div><div class="snm">${s.name}</div></div></td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:500">₹${s.price.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
      <td class="${up?'up':'dn'}" style="font-family:'JetBrains Mono',monospace">${up?'+':''}${s.chgPct.toFixed(2)}%</td>
      <td style="font-family:'JetBrains Mono',monospace;color:${s.rsi>70?'var(--red)':s.rsi<30?'var(--green)':'var(--text2)'}">${s.rsi}</td>
      <td style="font-family:'JetBrains Mono',monospace;color:var(--accent)">${s.conf}%</td>
      <td><span class="sig ${sig}">${s.signal.replace('STRONG ','S.')}</span></td>
      <td style="font-size:9px;color:var(--text3)">${s.sector}</td>
      <td style="font-size:10px;color:${s.trend.includes('BULL')?'var(--green)':s.trend.includes('BEAR')?'var(--red)':'var(--text2)'}">${s.trend}</td>
      <td onclick="event.stopPropagation()"><button class="ab bb" onclick="openBuyModal('${s.sym}')">Buy</button><button class="ab sb2" onclick="openBuyModalSell('${s.sym}')">Sell</button></td>
    </tr>`;
  }).join('');
}

function filterStocksTable(v) { stocksSearch = v; renderAllStocks(); }
function setSegment(seg, el) {
  stocksSegment = seg;
  document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderAllStocks();
}
function sortStocksTable(col) {
  if (stocksSortCol === col) stocksSortAsc = !stocksSortAsc;
  else { stocksSortCol = col; stocksSortAsc = true; }
  renderAllStocks();
}
function globalSearch(v) {
  goPage('allstocks', document.querySelector('[onclick*=allstocks]'));
  document.getElementById('stockSearch').value = v;
  filterStocksTable(v);
}

// ── PORTFOLIO ─────────────────────────────────────────────────
function renderPortfolio() {
  let inv = 0, cur = 0;
  const body = document.getElementById('portfolioBody');
  if (!appState.portfolio.length) {
    body.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text3);font-size:12px;font-family:'JetBrains Mono',monospace">No holdings yet. <a href="#" onclick="goPage('allstocks',document.querySelector('[onclick*=allstocks]'));return false" style="color:var(--accent)">Browse stocks →</a></td></tr>`;
  } else {
    body.innerHTML = appState.portfolio.map(h => {
      const s = ALL_STOCKS.find(x => x.sym === h.sym); if (!s) return '';
      const iv = h.avgCost * h.qty, cv = s.price * h.qty, pnl = cv - iv, pp = (pnl / iv * 100).toFixed(2);
      inv += iv; cur += cv;
      return `<tr onclick="selectStockAndGo('${s.sym}')">
        <td><div class="sym-c"><div class="sym">${s.sym}</div><div class="snm">${s.name}</div></div></td>
        <td style="font-family:'JetBrains Mono',monospace">${h.qty}</td>
        <td style="font-family:'JetBrains Mono',monospace">₹${h.avgCost.toFixed(2)}</td>
        <td style="font-family:'JetBrains Mono',monospace">₹${s.price.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
        <td style="font-family:'JetBrains Mono',monospace">₹${Math.floor(iv).toLocaleString('en-IN')}</td>
        <td style="font-family:'JetBrains Mono',monospace">₹${Math.floor(cv).toLocaleString('en-IN')}</td>
        <td class="${pnl>=0?'up':'dn'}" style="font-family:'JetBrains Mono',monospace">${pnl>=0?'+':'−'}₹${Math.floor(Math.abs(pnl)).toLocaleString('en-IN')} (${pnl>=0?'+':''}${pp}%)</td>
        <td onclick="event.stopPropagation()"><button class="ab bb" onclick="openBuyModal('${s.sym}')">Buy</button><button class="ab sb2" onclick="openBuyModalSell('${s.sym}')">Sell</button></td>
      </tr>`;
    }).join('');
  }
  const pnl = cur - inv, pp = inv > 0 ? (pnl / inv * 100).toFixed(2) : 0;
  document.getElementById('pInvested').textContent = '₹' + Math.floor(inv).toLocaleString('en-IN');
  document.getElementById('pCurrent').textContent  = '₹' + Math.floor(cur).toLocaleString('en-IN');
  document.getElementById('pPnl').textContent      = (pnl >= 0 ? '+' : '−') + '₹' + Math.floor(Math.abs(pnl)).toLocaleString('en-IN');
  document.getElementById('pPnl').style.color      = pnl >= 0 ? 'var(--green)' : 'var(--red)';
  document.getElementById('pPnlPct').textContent   = (pnl >= 0 ? '+' : '') + pp + '%';
  document.getElementById('pBalance').textContent  = '₹' + Math.floor(appState.wallet).toLocaleString('en-IN');
  buildPortChart(inv, cur);
}

function buildPortChart(inv, cur) {
  const ctx = document.getElementById('portChart').getContext('2d');
  if (portChartInst) portChartInst.destroy();
  const labels = ['3M ago','2M ago','1M ago','2W ago','1W ago','Today'];
  const vals   = labels.map((_, i) => {
    const t = i / 5;
    return +(inv * (0.85 + t * 0.15) + (cur - inv) * t * 0.8 + Math.random() * inv * 0.02).toFixed(0);
  });
  vals[vals.length - 1] = Math.max(cur, 1);
  const col = cur >= inv ? '#00e5a0' : '#ff4d6d';
  portChartInst = new Chart(ctx, {
    type:'line', data:{ labels, datasets:[{ label:'Portfolio Value', data:vals, borderColor:col, borderWidth:2, pointRadius:3, fill:true,
      backgroundColor:(c) => { const g = c.chart.ctx.createLinearGradient(0,0,0,200); g.addColorStop(0,col+'44'); g.addColorStop(1,col+'00'); return g; }, tension:0.4 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false}, tooltip:{ backgroundColor:'rgba(15,22,35,.95)', borderColor:'rgba(99,179,237,.2)', borderWidth:1, callbacks:{ label:c => '₹' + c.parsed.y.toLocaleString('en-IN') } } },
      scales:{ x:{ grid:{color:'rgba(99,179,237,.04)'}, ticks:{color:'#475569',font:{size:9,family:'JetBrains Mono'}} }, y:{ position:'right', grid:{color:'rgba(99,179,237,.04)'}, ticks:{color:'#475569',font:{size:9,family:'JetBrains Mono'},callback:v=>'₹'+v.toLocaleString('en-IN')} } } }
  });
}

// ── MARKETS / CHARTS ──────────────────────────────────────────
function updateMarketHeader(sym) {
  const s = ALL_STOCKS.find(x => x.sym === sym); if (!s) return;
  document.getElementById('mSym').textContent  = sym;
  document.getElementById('mSector').textContent = s.sector;
  document.getElementById('mName').textContent   = s.name + ' · NSE · ₹ INR';
  document.getElementById('mPrice').textContent  = '₹' + s.price.toLocaleString('en-IN', { minimumFractionDigits:2, maximumFractionDigits:2 });
  const up = s.chg >= 0;
  const ce = document.getElementById('mChg');
  ce.textContent = (up ? '▲ +' : '▼ ') + '₹' + Math.abs(s.chg).toFixed(2) + ' (' + (up?'+':'') + s.chgPct.toFixed(2) + '%)';
  ce.className   = up ? 'up' : 'dn';
  const se = document.getElementById('mSignalEl');
  const sc = s.signal.includes('BUY') ? { bg:'rgba(0,229,160,.12)', col:'var(--green)', br:'rgba(0,229,160,.3)' } : s.signal.includes('SELL') ? { bg:'rgba(255,77,109,.12)', col:'var(--red)', br:'rgba(255,77,109,.3)' } : { bg:'rgba(245,166,35,.1)', col:'var(--gold)', br:'rgba(245,166,35,.3)' };
  se.style.cssText = `padding:6px 12px;border-radius:7px;font-family:'Syne',sans-serif;font-size:10px;font-weight:700;letter-spacing:1px;background:${sc.bg};color:${sc.col};border:1px solid ${sc.br};`;
  se.textContent = s.signal;
  document.getElementById('predTarget').textContent = '₹' + s.target.toLocaleString('en-IN');
  document.getElementById('confPct').textContent    = s.conf + '%';
  document.getElementById('confBar').style.width    = s.conf + '%';
  document.getElementById('supportLvl').textContent = '₹' + s.sup.toLocaleString('en-IN');
  document.getElementById('resistLvl').textContent  = '₹' + s.res.toLocaleString('en-IN');
  document.getElementById('trendLbl').textContent   = s.trend;
  document.getElementById('rsiVal').textContent     = s.rsi;
}

function setTF(btn) {
  document.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  buildMainChart(curStock);
}

function genPriceData(base, n, vol) {
  const prices = [], labels = []; let p = base; const now = new Date();
  for (let i = n; i >= 0; i--) {
    p += +((Math.random() - 0.489) * vol).toFixed(2); prices.push(+p.toFixed(2));
    const d = new Date(now); d.setDate(d.getDate() - i);
    labels.push(d.toLocaleDateString('en-IN', { month:'short', day:'numeric' }));
  }
  return { prices, labels };
}

function buildMainChart(sym) {
  const s = ALL_STOCKS.find(x => x.sym === sym); if (!s) return;
  const { prices, labels } = genPriceData(s.price * 0.94, 30, s.price * 0.009);
  const ctx = document.getElementById('mainChart').getContext('2d');
  if (mainChartInst) mainChartInst.destroy();
  const ma20 = prices.map((_, i) => i < 20 ? null : +(prices.slice(i-20,i).reduce((a,b) => a+b) / 20).toFixed(2));
  const col  = s.chg >= 0 ? '#00e5a0' : '#ff4d6d';
  mainChartInst = new Chart(ctx, {
    type:'line', data:{ labels, datasets:[
      { label:sym, data:prices, borderColor:col, borderWidth:2, pointRadius:0, fill:true, backgroundColor:(c)=>{const g=c.chart.ctx.createLinearGradient(0,0,0,220);g.addColorStop(0,col+'44');g.addColorStop(1,col+'00');return g;}, tension:0.35, order:1 },
      { label:'MA20', data:ma20, borderColor:'rgba(0,212,255,.6)', borderWidth:1, pointRadius:0, fill:false, tension:0.35, borderDash:[4,4], order:2 }
    ]},
    options:{ responsive:true, maintainAspectRatio:false, interaction:{mode:'index',intersect:false}, plugins:{ legend:{display:true,labels:{color:'#94a3b8',font:{size:9,family:'JetBrains Mono'},boxWidth:16,padding:12}}, tooltip:{backgroundColor:'rgba(15,22,35,.95)',borderColor:'rgba(99,179,237,.2)',borderWidth:1,titleColor:'#e2e8f0',bodyColor:'#94a3b8',bodyFont:{family:'JetBrains Mono',size:10},padding:8,callbacks:{label:c=>'₹'+c.parsed.y.toLocaleString('en-IN')}} }, scales:{ x:{grid:{color:'rgba(99,179,237,.04)'},ticks:{color:'#475569',font:{size:8,family:'JetBrains Mono'},maxTicksLimit:8}}, y:{position:'right',grid:{color:'rgba(99,179,237,.04)'},ticks:{color:'#475569',font:{size:8,family:'JetBrains Mono'},callback:v=>'₹'+v.toLocaleString('en-IN')}} } }
  });
  updateMarketHeader(sym);
}

function renderMiniCharts() {
  const movers = [...ALL_STOCKS].sort((a,b) => Math.abs(b.chgPct) - Math.abs(a.chgPct)).slice(0,6);
  const wrap   = document.getElementById('miniChartsWrap');
  wrap.innerHTML = movers.map((m,i) => `
    <div style="background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:11px;cursor:pointer;transition:all .2s" onmouseover="this.style.borderColor='var(--border2)'" onmouseout="this.style.borderColor='var(--border)'" onclick="selectStockAndGo('${m.sym}')">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px">
        <span style="font-family:'Syne',sans-serif;font-size:12px;font-weight:700;color:${m.chgPct>=0?'var(--green)':'var(--red)'}">${m.sym}</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:11px;color:${m.chgPct>=0?'var(--green)':'var(--red)'}">${m.chgPct>=0?'+':''}${m.chgPct.toFixed(2)}%</span>
      </div>
      <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--text2);margin-bottom:5px">₹${m.price.toLocaleString('en-IN')}</div>
      <div style="height:46px;position:relative"><canvas id="mini${i}"></canvas></div>
    </div>`).join('');
  movers.forEach((m,i) => {
    const ctx  = document.getElementById('mini' + i).getContext('2d');
    const data = []; let v = m.price * 0.95;
    for (let j = 0; j < 20; j++) { v += (Math.random()-0.49)*(m.chgPct>=0?1:-1)*v*0.004; data.push(+v.toFixed(2)); }
    const col = m.chgPct >= 0 ? '#00e5a0' : '#ff4d6d';
    if (miniChartInsts[i]) miniChartInsts[i].destroy();
    miniChartInsts[i] = new Chart(ctx, { type:'line', data:{ labels:data.map((_,j)=>j), datasets:[{ data, borderColor:col, borderWidth:1.5, pointRadius:0, fill:true, backgroundColor:(c2)=>{const g=c2.chart.ctx.createLinearGradient(0,0,0,46);g.addColorStop(0,col+'33');g.addColorStop(1,col+'00');return g;}, tension:0.4 }] }, options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false},tooltip:{enabled:false}}, scales:{x:{display:false},y:{display:false}}, animation:{duration:600} } });
  });
}

// ── RISK METER ────────────────────────────────────────────────
function updateRiskMeter() {
  let risk = Math.round(ALL_STOCKS.reduce((a,s) => a+s.rsi, 0) / ALL_STOCKS.length * 0.7 + Math.random()*10);
  risk = Math.min(100, Math.max(0, risk));
  const col = risk < 31 ? 'var(--green)' : risk < 61 ? 'var(--gold)' : 'var(--red)';
  const lbl = risk < 31 ? 'LOW RISK — SAFE TO INVEST' : risk < 61 ? 'MODERATE RISK — PROCEED WITH CAUTION' : 'HIGH RISK — TRADE WITH CAUTION';
  const rn  = document.getElementById('riskNum');   if (rn) { rn.textContent = risk; rn.style.color = col; }
  const rl  = document.getElementById('riskLabel'); if (rl) rl.textContent = lbl;
  const gn  = document.getElementById('gaugeNeedle'); if (gn) gn.setAttribute('transform', `rotate(${-90+(risk/100)*180} 90 90)`);
  const gp  = document.getElementById('gaugePath');   if (gp) { gp.setAttribute('stroke', col); gp.setAttribute('stroke-dashoffset', (220-(220*risk/100)).toFixed(1)); }
}

// ── MARKET MOOD DETECTOR ──────────────────────────────────────
function updateMoodDetector() {
  const total = ALL_STOCKS.length;
  const bC  = ALL_STOCKS.filter(s => s.chgPct >  0.5).length;
  const beC = ALL_STOCKS.filter(s => s.chgPct < -0.5).length;
  const nC  = total - bC - beC;
  const bPct = Math.round(bC/total*100), nPct = Math.round(nC/total*100), bePct = 100 - bPct - nPct;
  const mood = bPct > 50 ? { e:'😊', n:'BULLISH', d:`${bPct}% positive sentiment today` } : bePct > 50 ? { e:'😟', n:'BEARISH', d:`${bePct}% negative sentiment` } : { e:'😐', n:'NEUTRAL', d:'Mixed market sentiments' };
  ['dashMoodEmoji','newsMoodEmoji'].forEach(id => { const e=document.getElementById(id); if(e) e.textContent=mood.e; });
  ['dashMoodName','newsMoodName'].forEach(id   => { const e=document.getElementById(id); if(e) e.textContent=mood.n; });
  ['dashMoodDesc','newsMoodDesc'].forEach(id   => { const e=document.getElementById(id); if(e) e.textContent=mood.d; });
  ['dMsBull','nsBull'].forEach(id => { const e=document.getElementById(id); if(e) e.style.flex=bPct;  });
  ['dMsNeu','nsNeu'].forEach(id   => { const e=document.getElementById(id); if(e) e.style.flex=nPct;  });
  ['dMsBear','nsBear'].forEach(id => { const e=document.getElementById(id); if(e) e.style.flex=bePct; });
  ['dBullPct','nbullPct'].forEach(id => { const e=document.getElementById(id); if(e) e.textContent=bPct+'%';  });
  ['dNeuPct','nneuPct'].forEach(id   => { const e=document.getElementById(id); if(e) e.textContent=nPct+'%';  });
  ['dBearPct','nbearPct'].forEach(id => { const e=document.getElementById(id); if(e) e.textContent=bePct+'%'; });
}

// ── NEWS AI ───────────────────────────────────────────────────
function renderNewsAI() {
  const list = document.getElementById('newsList'); if (!list) return;
  list.innerHTML = NEWS_DATA.map(n => `
    <div class="nr">
      <div class="nr-head"><span class="nr-sent ${n.sent}">${n.sent==='pos'?'● BULLISH':n.sent==='neg'?'● BEARISH':'● NEUTRAL'}</span><span class="nr-src">${n.src} · ${n.time}</span></div>
      <div class="nr-title">${n.title}</div>
    </div>`).join('');
}

// ── AUTO-TRADING BOT ──────────────────────────────────────────
function buildStrats() {
  const g = document.getElementById('stratGrid'); if (!g) return;
  g.innerHTML = STRATS.map(s => `<div class="strat-c ${s.id===selectedStrat?'sel':''}" onclick="selStrat('${s.id}',this)"><div class="strat-n">${s.name}</div><div class="strat-d">${s.desc}</div></div>`).join('');
}

function selStrat(id, el) {
  selectedStrat = id;
  document.querySelectorAll('.strat-c').forEach(c => c.classList.remove('sel'));
  el.classList.add('sel');
}

function toggleBot() { if (botRunning) stopBot(); else startBot(); }

function startBot() {
  botRunning = true; botTrades = 0; botPnl = 0; botWins = 0;
  document.getElementById('botDot').className      = 'bot-dot on';
  document.getElementById('botStatusTxt').textContent  = 'Bot Running';
  document.getElementById('botStatusSub').textContent  = 'Strategy: ' + STRATS.find(s => s.id === selectedStrat).name;
  document.getElementById('botTogBtn').className   = 'bot-tog stop';
  document.getElementById('botTogBtn').innerHTML   = '■ Stop Bot';
  document.getElementById('bsStatus').textContent  = 'RUNNING';
  document.getElementById('bsStatus').style.color  = 'var(--green)';
  const log = document.getElementById('botLog'); log.innerHTML = '';
  addBotLog(`[BOT STARTED] Strategy: ${selectedStrat} | Capital: ₹${document.getElementById('botCapital').value}`);
  botInterval = setInterval(() => {
    const stocks = ALL_STOCKS.filter(s => s.signal.includes('BUY'));
    const s      = stocks[Math.floor(Math.random() * stocks.length)]; if (!s) return;
    const qty    = Math.floor(1 + Math.random() * 5);
    const pnlAmt = +((Math.random() - 0.38) * s.price * qty * 0.015).toFixed(2);
    const win    = pnlAmt > 0;
    botTrades++; botPnl += pnlAmt; if (win) botWins++;
    addBotLog(`[${new Date().toLocaleTimeString('en-IN',{hour12:false})}] ${Math.random()>0.4?'BUY':'SELL'} ${qty}x ${s.sym} @ ₹${s.price.toFixed(2)} → P&L: ${pnlAmt>=0?'+':''}₹${pnlAmt.toFixed(2)}`);
    document.getElementById('bsTrades').textContent = botTrades;
    document.getElementById('bsPnl').textContent    = (botPnl>=0?'+':'−') + '₹' + Math.abs(botPnl).toFixed(0);
    document.getElementById('bsPnl').style.color    = botPnl >= 0 ? 'var(--green)' : 'var(--red)';
    document.getElementById('bsWin').textContent    = Math.round(botWins / botTrades * 100) + '%';
  }, 3000);
}

function stopBot() {
  botRunning = false; clearInterval(botInterval);
  document.getElementById('botDot').className      = 'bot-dot off';
  document.getElementById('botStatusTxt').textContent = 'Bot Stopped';
  document.getElementById('botStatusSub').textContent = `Total P&L: ${botPnl>=0?'+':''}₹${botPnl.toFixed(2)} | Trades: ${botTrades}`;
  document.getElementById('botTogBtn').className   = 'bot-tog start';
  document.getElementById('botTogBtn').innerHTML   = '▶ Start Bot';
  document.getElementById('bsStatus').textContent  = 'STOPPED';
  document.getElementById('bsStatus').style.color  = 'var(--text3)';
  addBotLog(`[BOT STOPPED] Total trades: ${botTrades} | Total P&L: ₹${botPnl.toFixed(2)}`);
}

function addBotLog(txt) {
  const log = document.getElementById('botLog'); if (!log) return;
  const d   = document.createElement('div'); d.textContent = txt;
  log.appendChild(d); log.scrollTop = log.scrollHeight;
}

// ── SIMULATION ────────────────────────────────────────────────
function buildSimStocks() {
  const sel = document.getElementById('simStock'); if (!sel) return;
  sel.innerHTML = ALL_STOCKS.map(s => `<option value="${s.sym}">${s.sym} — ₹${s.price.toFixed(0)}</option>`).join('');
}

function runSim() {
  const sym  = document.getElementById('simStock').value;
  const amt  = parseFloat(document.getElementById('simAmt').value)  || 10000;
  const days = parseInt(document.getElementById('simDays').value)   || 30;
  const s    = ALL_STOCKS.find(x => x.sym === sym); if (!s) return;
  const dailyRet = (s.chgPct / 100) / 30 * days;
  const finalVal = +(amt * (1 + dailyRet + (Math.random()-0.4)*0.15*dailyRet)).toFixed(2);
  const pnl  = +(finalVal - amt).toFixed(2);
  const ret  = +(pnl / amt * 100).toFixed(2);
  document.getElementById('simInvested').textContent = '₹' + amt.toLocaleString('en-IN');
  document.getElementById('simFinal').textContent    = '₹' + finalVal.toLocaleString('en-IN');
  document.getElementById('simFinal').style.color    = finalVal >= amt ? 'var(--green)' : 'var(--red)';
  document.getElementById('simPnl').textContent      = (pnl>=0?'+':'−') + '₹' + Math.abs(pnl).toLocaleString('en-IN');
  document.getElementById('simPnl').className        = 'simc-v ' + (pnl>=0?'up':'dn');
  document.getElementById('simRet').textContent      = (ret>=0?'+':'') + ret + '%';
  document.getElementById('simRet').className        = 'simc-v ' + (ret>=0?'up':'dn');
  document.getElementById('simRes').classList.add('show');
  const ctx = document.getElementById('simChart').getContext('2d');
  if (simChartInst) simChartInst.destroy();
  const pts = [amt];
  for (let i = 1; i <= days; i++) pts.push(+(pts[pts.length-1] * (1 + (dailyRet/days) + (Math.random()-0.48)*0.015)).toFixed(2));
  pts[pts.length - 1] = finalVal;
  const col = finalVal >= amt ? '#00e5a0' : '#ff4d6d';
  simChartInst = new Chart(ctx, {
    type:'line', data:{ labels: Array.from({length:days+1},(_,i)=>i===0?'Start':i===days?'End':'D'+i),
      datasets:[
        { label:'Value', data:pts, borderColor:col, borderWidth:2, pointRadius:0, fill:true, backgroundColor:(c)=>{const g=c.chart.ctx.createLinearGradient(0,0,0,160);g.addColorStop(0,col+'44');g.addColorStop(1,col+'00');return g;}, tension:0.4 },
        { label:'Break Even', data:Array(days+1).fill(amt), borderColor:'rgba(255,255,255,.2)', borderWidth:1, pointRadius:0, fill:false, borderDash:[4,4] }
      ]},
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:true,labels:{color:'#94a3b8',font:{size:9,family:'JetBrains Mono'},boxWidth:14}}, tooltip:{backgroundColor:'rgba(15,22,35,.95)',borderColor:'rgba(99,179,237,.2)',borderWidth:1,callbacks:{label:c=>'₹'+c.parsed.y.toLocaleString('en-IN')}} }, scales:{ x:{display:false}, y:{position:'right',grid:{color:'rgba(99,179,237,.04)'},ticks:{color:'#475569',font:{size:8,family:'JetBrains Mono'},callback:v=>'₹'+v.toLocaleString('en-IN')}} } }
  });
}

// ── CANDLESTICK PATTERNS ──────────────────────────────────────
function renderPatterns() {
  const g = document.getElementById('patGrid'); if (!g) return;
  g.innerHTML = PATTERNS.map(p => `
    <div class="pat-c" onclick="selectStockAndGo('${p.sym}')">
      <div class="pat-n">${p.name}</div>
      <div class="pat-s">${p.sym}</div>
      <span class="pat-tag ${p.signal==='BULLISH'?'bull':'bear'}" style="${p.signal==='NEUTRAL'?'background:rgba(245,166,35,.1);color:var(--gold)':''}">${p.signal}</span>
      <div class="pat-conf">Confidence: ${p.conf} · ${p.desc}</div>
    </div>`).join('');
}

// ── SMART ALERTS ──────────────────────────────────────────────
function renderAlerts() {
  const el = document.getElementById('alertList'); if (!el) return;
  el.innerHTML = ALERTS_DATA.map(a => `
    <div class="alert-row" style="border-left:2px solid ${a.type==='b'?'var(--green)':a.type==='s'?'var(--red)':'var(--gold)'}">
      <span class="alert-ico">${a.ico}</span>
      <div class="alert-inf"><div class="alert-title">${a.title}</div><div class="alert-desc">${a.desc}</div><div class="alert-time">${a.time}</div></div>
      <span class="alert-tag ${a.type==='b'?'b':a.type==='s'?'s':'w'}">${a.tag}</span>
    </div>`).join('');
}

// ── PORTFOLIO HEALTH ──────────────────────────────────────────
function updateHealthScoreCalc() {
  const cats = [
    { name:'Diversification', score: appState.portfolio.length > 3 ? 80 : appState.portfolio.length > 1 ? 55 : 20, color:'var(--accent)' },
    { name:'Risk Level',      score: 72,                                                                              color:'var(--green)' },
    { name:'Returns',         score: appState.portfolio.length > 0 ? 65 : 40,                                        color:'var(--gold)'  },
    { name:'Liquidity',       score: 85,                                                                              color:'var(--green)' },
  ];
  const overall = Math.round(cats.reduce((a,h) => a + h.score, 0) / cats.length);
  const col     = overall >= 70 ? 'var(--green)' : overall >= 50 ? 'var(--gold)' : 'var(--red)';
  const grade   = overall >= 80 ? 'EXCELLENT'  : overall >= 70 ? 'GOOD' : overall >= 50 ? 'FAIR' : 'POOR';
  const circ    = 326.7, off = circ - (circ * (overall / 100));
  ['healthNumDash','healthNumFull'].forEach(id => { const e=document.getElementById(id); if(e){e.textContent=overall;e.style.color=col;} });
  ['healthProgDash','healthProgFull'].forEach(id => { const e=document.getElementById(id); if(e){e.style.strokeDashoffset=off;e.style.stroke=col;} });
  const hg = document.getElementById('healthGrade');   if (hg) hg.textContent = grade;
  const ht = document.getElementById('healthTitle2');  if (ht) ht.textContent = 'Your Portfolio is ' + grade;
  const hs = document.getElementById('healthSummary'); if (hs) hs.innerHTML = 'Your portfolio health is <strong style="color:'+col+'">'+grade+'</strong>. ' + (overall >= 70 ? 'Looking strong! Consider adding more positions.' : 'Consider diversifying across more sectors.');
  const hb = document.getElementById('healthBarsDash');
  if (hb) hb.innerHTML = cats.map(h => `<div style="margin-bottom:5px"><div style="display:flex;justify-content:space-between;margin-bottom:3px"><span style="font-size:10px;color:var(--text2)">${h.name}</span><span style="font-family:'JetBrains Mono',monospace;font-size:10px;color:${h.color}">${h.score}%</span></div><div style="height:3px;background:rgba(255,255,255,.07);border-radius:2px;overflow:hidden"><div style="height:100%;width:${h.score}%;background:${h.color};border-radius:2px;transition:width 1s"></div></div></div>`).join('');
  const hc = document.getElementById('healthCats');
  if (hc) hc.innerHTML = cats.map(h => `<div class="hcat"><div class="hcat-name">${h.name}</div><div class="hcat-bar"><div class="hcat-fill" style="width:${h.score}%;background:${h.color}"></div></div><div class="hcat-score" style="color:${h.color}">${h.score}/100</div></div>`).join('');
}
function renderHealth() { updateHealthScoreCalc(); }

// ── ADMIN ─────────────────────────────────────────────────────
function renderAdmin() {
  const spark = document.getElementById('admSpark'); if (!spark) return;
  const data  = [42,68,55,91,78,103,88], max = Math.max(...data);
  spark.innerHTML = data.map((v,i) => `<div class="bs" style="height:${(v/max*100)}%;background:${i===data.length-1?'var(--accent)':'rgba(0,212,255,.3)'}"></div>`).join('');
  const users = getUsers();
  const allU  = [
    { name:'Demo User', email:'demo@neuraltrade.in', joined:'Jan 2025', trades:142, status:'a' },
    ...users.map(u => ({ name:u.name, email:u.email, joined:new Date(u.createdAt).toLocaleDateString('en-IN',{month:'short',year:'numeric'}), trades:Math.floor(Math.random()*50), status:'a' })),
    { name:'Arjun Sharma', email:'arjun@example.com', joined:'Feb 2025', trades:89, status:'a' },
    { name:'Priya Nair',   email:'priya@example.com', joined:'Mar 2025', trades:34, status:'i' },
  ];
  document.getElementById('admUsers').textContent = 247 + users.length;
  document.getElementById('admBody').innerHTML = allU.slice(0,8).map(u => `
    <tr>
      <td>${u.name}</td>
      <td style="color:var(--text2);font-family:'JetBrains Mono',monospace;font-size:10px">${u.email}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-size:10px;color:var(--text3)">${u.joined}</td>
      <td style="font-family:'JetBrains Mono',monospace">${u.trades}</td>
      <td><span class="u-status ${u.status}">${u.status==='a'?'ACTIVE':'INACTIVE'}</span></td>
      <td><button onclick="showToast('User details coming soon','info')" style="font-size:9px;padding:3px 8px;border-radius:5px;border:1px solid rgba(0,212,255,.2);cursor:pointer;background:rgba(0,212,255,.1);color:var(--accent)">View</button></td>
    </tr>`).join('');
}

// ── NOTIFICATIONS ─────────────────────────────────────────────
function renderNotifs() {
  const body = document.getElementById('notifBody'); if (!body) return;
  body.innerHTML = notifications.map((n,i) => `
    <div class="ni ${n.type}" onclick="dismissNotif(${i})">
      <div class="ni-row"><span class="ni-ico">${n.ico}</span><div class="ni-txt"><div class="ni-ttl">${n.title}</div><div class="ni-sub">${n.sub}</div><div class="ni-time">${n.time}</div></div></div>
    </div>`).join('');
  document.getElementById('nbCount').textContent   = notifications.length;
  document.getElementById('alertBadge').textContent = ALERTS_DATA.filter(a => a.type === 'b').length;
}
function togNotif()     { document.getElementById('notifPanel').classList.toggle('show'); }
function dismissNotif(i){ notifications.splice(i, 1); renderNotifs(); }
function clearNotifs()  { notifications = []; renderNotifs(); document.getElementById('notifPanel').classList.remove('show'); }
document.addEventListener('click', e => {
  const p = document.getElementById('notifPanel'), b = document.getElementById('notifBtn');
  if (p && !p.contains(e.target) && b && !b.contains(e.target)) p.classList.remove('show');
});

// ── FILTER DRAWER ─────────────────────────────────────────────
function openFilter()  { document.getElementById('filterOverlay').classList.add('show');    document.getElementById('filterDrawer').classList.add('open'); }
function closeFilter() { document.getElementById('filterOverlay').classList.remove('show'); document.getElementById('filterDrawer').classList.remove('open'); }

function togglePill(el) {
  const group = el.dataset.group, val = el.dataset.val;
  el.classList.toggle('active');
  if (['sector','signal','chgFilter'].includes(group)) {
    const arr = filterState[group], idx = arr.indexOf(val);
    if (idx > -1) arr.splice(idx, 1); else arr.push(val);
  }
}

function updateRange(type) {
  const min = +document.getElementById(type + 'Min').value;
  const max = +document.getElementById(type + 'Max').value;
  const pMin = min / (type === 'price' ? 15000 : 100) * 100;
  const pMax = max / (type === 'price' ? 15000 : 100) * 100;
  const fill = document.getElementById(type + 'Fill');
  if (fill) { fill.style.left = pMin + '%'; fill.style.width = (pMax - pMin) + '%'; }
  const lbl  = document.getElementById(type + 'RangeLabel');
  if (lbl)  lbl.textContent = type === 'price' ? `₹${min} — ₹${max.toLocaleString('en-IN')}` : `${min} — ${max}`;
  filterState[type + 'Min'] = min; filterState[type + 'Max'] = max;
}

function updateConfRange() {
  const v    = +document.getElementById('confMin').value; filterState.confMin = v;
  const lbl  = document.getElementById('confLabel');   if (lbl)  lbl.textContent = '≥ ' + v + '%';
  const fill = document.getElementById('confFill');    if (fill) { fill.style.left = '0'; fill.style.width = v + '%'; }
}

function applyFilters() {
  filterState.sortBy    = document.getElementById('fSortBy').value;
  filterState.sw52High  = document.getElementById('sw52High').checked;
  filterState.swHighVol = document.getElementById('swHighVol').checked;
  filterState.swHighConf= document.getElementById('swHighConf').checked;
  filterState.swDividend= document.getElementById('swDividend').checked;
  renderActiveChips(); runScreener(); closeFilter();
  if (!document.getElementById('page-markets').classList.contains('active'))
    goPage('markets', document.querySelector('[onclick*=markets]'));
}

function resetFilters() {
  filterState = { sortBy:'', sector:[], signal:[], priceMin:0, priceMax:15000, rsiMin:0, rsiMax:100, confMin:0, chgFilter:[], sw52High:false, swHighVol:false, swHighConf:false, swDividend:false };
  document.querySelectorAll('.fpill').forEach(p => p.classList.remove('active'));
  ['sw52High','swHighVol','swHighConf','swDividend'].forEach(id => document.getElementById(id).checked = false);
  document.getElementById('fSortBy').value = '';
  document.getElementById('priceMin').value = 0; document.getElementById('priceMax').value = 15000;
  document.getElementById('rsiMin').value   = 0; document.getElementById('rsiMax').value   = 100;
  document.getElementById('confMin').value  = 0;
  updateRange('price'); updateRange('rsi'); updateConfRange();
  renderActiveChips(); document.getElementById('screenerWrap').classList.remove('show');
}

function renderActiveChips() {
  const f = filterState, chips = [];
  if (f.sortBy) chips.push({ label:'Sort: '+f.sortBy, key:'sortBy' });
  f.sector.forEach(s    => chips.push({ label:'Sector: '+s, key:'sector:'+s }));
  f.signal.forEach(s    => chips.push({ label:'Signal: '+s, key:'signal:'+s }));
  f.chgFilter.forEach(s => chips.push({ label:s, key:'chgFilter:'+s }));
  if (f.priceMin>0||f.priceMax<15000) chips.push({ label:'₹'+f.priceMin+'–₹'+f.priceMax, key:'priceRange' });
  if (f.rsiMin>0||f.rsiMax<100)       chips.push({ label:'RSI '+f.rsiMin+'–'+f.rsiMax,    key:'rsiRange'   });
  if (f.confMin>0)    chips.push({ label:'Conf≥'+f.confMin+'%', key:'confMin'    });
  if (f.sw52High)     chips.push({ label:'52W High',             key:'sw52High'   });
  if (f.swHighVol)    chips.push({ label:'High Vol',             key:'swHighVol'  });
  if (f.swHighConf)   chips.push({ label:'AI>70%',               key:'swHighConf' });
  if (f.swDividend)   chips.push({ label:'Dividend',             key:'swDividend' });

  const bar = document.getElementById('activeFiltersBar');
  if (!chips.length) {
    bar.classList.remove('show');
    document.getElementById('screenerWrap').classList.remove('show');
    ['filterBadge','filterBadge2'].forEach(id => { const e=document.getElementById(id); if(e) e.classList.remove('show'); });
    document.getElementById('fdCount').textContent = '0 active'; return;
  }
  document.getElementById('afChips').innerHTML = chips.map(c => `<div class="af-chip" onclick="removeChip('${c.key}')">${c.label} <span>×</span></div>`).join('');
  bar.classList.add('show');
  ['filterBadge','filterBadge2'].forEach(id => { const e=document.getElementById(id); if(e){e.textContent=chips.length;e.classList.add('show');} });
  document.getElementById('fdCount').textContent = chips.length + ' active';
}

function removeChip(key) {
  if      (key === 'sortBy')    filterState.sortBy   = '';
  else if (key === 'priceRange'){ filterState.priceMin=0; filterState.priceMax=15000; }
  else if (key === 'rsiRange')  { filterState.rsiMin=0;   filterState.rsiMax=100;    }
  else if (key === 'confMin')   filterState.confMin  = 0;
  else if (key.startsWith('sector:'))    filterState.sector    = filterState.sector.filter(s    => s !== key.split(':')[1]);
  else if (key.startsWith('signal:'))    filterState.signal    = filterState.signal.filter(s    => s !== key.split(':')[1]);
  else if (key.startsWith('chgFilter:')) filterState.chgFilter = filterState.chgFilter.filter(s => s !== key.split(':')[1]);
  else filterState[key] = false;
  renderActiveChips(); runScreener();
}

function runScreener() {
  const f = filterState;
  let results = [...ALL_STOCKS].filter(s => {
    if (f.sector.length    && !f.sector.includes(s.sector))  return false;
    if (f.signal.length    && !f.signal.includes(s.signal))  return false;
    if (s.price < f.priceMin || s.price > f.priceMax)        return false;
    if (s.rsi   < f.rsiMin   || s.rsi   > f.rsiMax)          return false;
    if (s.conf  < f.confMin)                                  return false;
    if (f.sw52High   && !s.near52h) return false;
    if (f.swHighVol  && !s.hiVol)   return false;
    if (f.swHighConf && s.conf < 70) return false;
    if (f.swDividend && !s.div)     return false;
    if (f.chgFilter.includes('gainers')  && s.chgPct <= 0)   return false;
    if (f.chgFilter.includes('losers')   && s.chgPct >= 0)   return false;
    if (f.chgFilter.includes('big_move') && Math.abs(s.chgPct) < 3) return false;
    return true;
  });
  if (f.sortBy === 'price_asc')  results.sort((a,b) => a.price  - b.price);
  if (f.sortBy === 'price_desc') results.sort((a,b) => b.price  - a.price);
  if (f.sortBy === 'chg_desc')   results.sort((a,b) => b.chgPct - a.chgPct);
  if (f.sortBy === 'chg_asc')    results.sort((a,b) => a.chgPct - b.chgPct);
  if (f.sortBy === 'rsi_asc')    results.sort((a,b) => a.rsi    - b.rsi);
  if (f.sortBy === 'conf_desc')  results.sort((a,b) => b.conf   - a.conf);
  if (screenerSortCol) results.sort((a,b) => {
    let av = screenerSortCol==='sym'?a.sym:a[screenerSortCol], bv = screenerSortCol==='sym'?b.sym:b[screenerSortCol];
    return typeof av==='string'?(screenerSortAsc?av.localeCompare(bv):bv.localeCompare(av)):(screenerSortAsc?av-bv:bv-av);
  });
  const wrap = document.getElementById('screenerWrap'); wrap.classList.add('show');
  document.getElementById('screenerCount').textContent = results.length + ' results';
  if (!results.length) { document.getElementById('screenerBody').innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--text3);font-size:11px">No stocks match. Try relaxing filters.</td></tr>'; return; }
  document.getElementById('screenerBody').innerHTML = results.map(s => {
    const up = s.chgPct >= 0, sig = s.signal.includes('BUY')?'b':s.signal.includes('SELL')?'s':'h';
    return `<tr onclick="selectStockAndGo('${s.sym}')">
      <td><div class="sym-c"><div class="sym">${s.sym}</div></div></td>
      <td style="font-family:'JetBrains Mono',monospace">₹${s.price.toLocaleString('en-IN')}</td>
      <td class="${up?'up':'dn'}" style="font-family:'JetBrains Mono',monospace">${up?'+':''}${s.chgPct.toFixed(2)}%</td>
      <td style="font-family:'JetBrains Mono',monospace;color:${s.rsi>70?'var(--red)':s.rsi<30?'var(--green)':'var(--text2)'}">${s.rsi}</td>
      <td style="font-family:'JetBrains Mono',monospace;color:var(--accent)">${s.conf}%</td>
      <td><span class="sig ${sig}">${s.signal.replace('STRONG ','S.')}</span></td>
      <td onclick="event.stopPropagation()"><button class="ab bb" onclick="openBuyModal('${s.sym}')">Buy</button></td>
    </tr>`;
  }).join('');
}
function sortScreener(col) {
  if (screenerSortCol===col) screenerSortAsc=!screenerSortAsc; else{screenerSortCol=col;screenerSortAsc=true;}
  runScreener();
}

// ── BUY / SELL MODAL ──────────────────────────────────────────
function openBuyModal(sym) {
  bmCurrentSym = sym; bmType = 'buy'; setupBuyModal(sym);
  document.getElementById('buyModal').classList.add('show');
  document.getElementById('buyFormWrap').style.display = 'block';
  document.getElementById('orderSuccess').classList.remove('show');
  document.getElementById('bmBuyTab').classList.add('active');
  document.getElementById('bmSellTab').classList.remove('active');
  document.getElementById('bmConfirmBtn').className  = 'bm-go buyg';
  document.getElementById('bmConfirmTxt').textContent = '⬆ Place BUY Order';
  document.getElementById('bmErr').classList.remove('show');
}
function openBuyModalSell(sym) { openBuyModal(sym); setBmType('sell'); }

function setupBuyModal(sym) {
  const s = ALL_STOCKS.find(x => x.sym === sym); if (!s) return;
  document.getElementById('bmSym').textContent  = sym;
  document.getElementById('bmName').textContent = s.name;
  document.getElementById('bmPrice').textContent = '₹' + s.price.toLocaleString('en-IN', { minimumFractionDigits:2, maximumFractionDigits:2 });
  const up = s.chgPct >= 0;
  document.getElementById('bmChg').textContent  = (up ? '+' : '') + s.chgPct.toFixed(2) + '%';
  document.getElementById('bmChg').className    = 'bm-pc ' + (up ? 'up' : 'dn');
  document.getElementById('bmLimitPrice').value = s.price.toFixed(2);
  document.getElementById('bmQty').value        = 1;
  updateOrderSummary();
}
function closeBuyModal()          { document.getElementById('buyModal').classList.remove('show'); }
function closeBuyModalOutside(e)  { if (e.target === document.getElementById('buyModal')) closeBuyModal(); }

function setBmType(t) {
  bmType = t;
  document.getElementById('bmBuyTab').classList.toggle('active',  t === 'buy');
  document.getElementById('bmSellTab').classList.toggle('active', t === 'sell');
  document.getElementById('bmConfirmBtn').className  = 'bm-go ' + (t === 'buy' ? 'buyg' : 'sellg');
  document.getElementById('bmConfirmTxt').textContent = t === 'buy' ? '⬆ Place BUY Order' : '⬇ Place SELL Order';
  document.getElementById('bmErr').classList.remove('show');
  updateOrderSummary();
}
function setOrderType(el, t) {
  bmOrderType = t;
  document.querySelectorAll('.ot-btn').forEach(b => b.classList.remove('active')); el.classList.add('active');
  document.getElementById('limitPriceField').style.display = t !== 'market' ? 'block' : 'none';
  updateOrderSummary();
}
function changeQty(d) { const i=document.getElementById('bmQty'); i.value=Math.max(1,(parseInt(i.value)||1)+d); updateOrderSummary(); }

function updateOrderSummary() {
  const s    = ALL_STOCKS.find(x => x.sym === bmCurrentSym); if (!s) return;
  const qty  = Math.max(1, parseInt(document.getElementById('bmQty').value) || 1);
  const price= bmOrderType !== 'market' ? (parseFloat(document.getElementById('bmLimitPrice').value) || s.price) : s.price;
  const sub  = price * qty, brk = +(sub*0.001).toFixed(2), stt = +(sub*0.001).toFixed(2), tot = +(sub+brk+stt).toFixed(2);
  document.getElementById('sumPrice').textContent    = '₹' + price.toLocaleString('en-IN', { minimumFractionDigits:2 });
  document.getElementById('sumQty').textContent      = qty;
  document.getElementById('sumBrokerage').textContent= '₹' + brk.toLocaleString('en-IN');
  document.getElementById('sumStt').textContent      = '₹' + stt.toLocaleString('en-IN');
  document.getElementById('sumTotal').textContent    = '₹' + tot.toLocaleString('en-IN', { minimumFractionDigits:2 });
  document.getElementById('sumBalance').textContent  = '₹' + Math.floor(appState.wallet).toLocaleString('en-IN');
}
function updateBuyModalPrice() { if (!document.getElementById('buyModal').classList.contains('show')) return; setupBuyModal(bmCurrentSym); }

function confirmOrder() {
  const s     = ALL_STOCKS.find(x => x.sym === bmCurrentSym); if (!s) return;
  const qty   = Math.max(1, parseInt(document.getElementById('bmQty').value) || 1);
  const price = bmOrderType !== 'market' ? (parseFloat(document.getElementById('bmLimitPrice').value) || s.price) : s.price;
  const total = +(price * qty * 1.002).toFixed(2);
  document.getElementById('bmErr').classList.remove('show');
  if (bmType === 'buy') {
    if (total > appState.wallet) {
      document.getElementById('bmErrMsg').textContent = `Insufficient funds. Need ₹${total.toLocaleString('en-IN')}, have ₹${Math.floor(appState.wallet).toLocaleString('en-IN')}.`;
      document.getElementById('bmErr').classList.add('show'); return;
    }
    document.getElementById('bmSpin').classList.add('show'); document.getElementById('bmConfirmTxt').style.opacity = 0;
    setTimeout(() => {
      appState.wallet -= total;
      const ex = appState.portfolio.find(h => h.sym === bmCurrentSym);
      if (ex) { ex.avgCost = +((ex.avgCost*ex.qty + price*qty)/(ex.qty+qty)).toFixed(2); ex.qty += qty; }
      else appState.portfolio.push({ sym:bmCurrentSym, qty, avgCost:+price.toFixed(2) });
      saveUserData(); updateDashStats();
      document.getElementById('bmSpin').classList.remove('show'); document.getElementById('bmConfirmTxt').style.opacity = 1;
      showOrderSuccess('buy', bmCurrentSym, qty, price, total);
    }, 1200);
  } else {
    const holding = appState.portfolio.find(h => h.sym === bmCurrentSym);
    if (!holding || holding.qty < qty) {
      document.getElementById('bmErrMsg').textContent = `You only hold ${holding?holding.qty:0} shares of ${bmCurrentSym}.`;
      document.getElementById('bmErr').classList.add('show'); return;
    }
    document.getElementById('bmSpin').classList.add('show'); document.getElementById('bmConfirmTxt').style.opacity = 0;
    setTimeout(() => {
      const proceeds = +(price * qty * 0.998).toFixed(2);
      appState.wallet += proceeds; holding.qty -= qty;
      if (holding.qty === 0) appState.portfolio = appState.portfolio.filter(h => h.sym !== bmCurrentSym);
      saveUserData(); updateDashStats();
      document.getElementById('bmSpin').classList.remove('show'); document.getElementById('bmConfirmTxt').style.opacity = 1;
      showOrderSuccess('sell', bmCurrentSym, qty, price, proceeds);
    }, 1200);
  }
}

function showOrderSuccess(type, sym, qty, price, amt) {
  document.getElementById('buyFormWrap').style.display = 'none';
  const suc = document.getElementById('orderSuccess'); suc.classList.add('show');
  const si  = document.getElementById('successIcon'); si.className = 'suc-i ' + (type==='buy'?'b':'s'); si.textContent = type==='buy'?'✓':'↓';
  document.getElementById('successTitle').textContent  = type==='buy' ? 'Order Executed! 🎉' : 'Sold Successfully!';
  document.getElementById('successDetail').innerHTML   = `<strong>${type==='buy'?'Bought':'Sold'} ${qty} × ${sym}</strong><br>@ ₹${price.toLocaleString('en-IN',{minimumFractionDigits:2})}<br>${type==='buy'?'Total Paid':'Proceeds'}: <strong>₹${amt.toLocaleString('en-IN',{minimumFractionDigits:2})}</strong><br><span style="color:var(--text3);font-size:10px">Wallet: ₹${Math.floor(appState.wallet).toLocaleString('en-IN')}</span>`;
  showToast(`${type==='buy'?'Bought':'Sold'} ${qty} ${sym} @ ₹${price.toFixed(0)}`, 'success');
  notifications.unshift({ type:type==='buy'?'buy-n':'sell-n', ico:type==='buy'?'📈':'📉', title:`${type==='buy'?'Bought':'Sold'} ${qty} ${sym}`, sub:`@ ₹${price.toFixed(2)} | ${type==='buy'?'Total':'Proceeds'}: ₹${amt.toFixed(2)}`, time:'Just now' });
  renderNotifs();
}

// ── AI CHAT ───────────────────────────────────────────────────
function buildQChips() {
  const el = document.getElementById('qChips'); if (!el) return;
  el.innerHTML = LANG_MAP[lang].qchips.map(c =>
    `<div onclick="quickChat('${c}')" style="font-size:9px;padding:3px 9px;border-radius:20px;cursor:pointer;background:rgba(0,212,255,.06);border:1px solid var(--border2);color:var(--accent);font-family:'JetBrains Mono',monospace;transition:all .2s" onmouseover="this.style.background='rgba(0,212,255,.13)'" onmouseout="this.style.background='rgba(0,212,255,.06)'">${c}</div>`
  ).join('');
}

function initChat() {
  addChatMsg('bot', lang === 'ta'
    ? '👋 வணக்கம்! நான் NeuralAI. NSE/BSE பங்குகள் பற்றி கேளுங்கள்!'
    : '👋 Hi! I\'m **NeuralAI**, your market intelligence assistant.\n\nAsk me about any NSE/BSE stock, risk, or market trends!');
}

function addChatMsg(role, text) {
  const el = document.getElementById('chatMsgs');
  const d  = document.createElement('div'); d.className = 'msg ' + role;
  const t  = new Date().toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
  d.innerHTML = `<div class="msg-bubble">${text.replace(/\n/g,'<br>').replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>')}</div><div class="msg-time">${t}</div>`;
  el.appendChild(d); el.scrollTop = el.scrollHeight;
}

async function sendChat() {
  const inp = document.getElementById('chatInp'); const txt = inp.value.trim(); if (!txt) return;
  inp.value = ''; inp.style.height = 'auto'; document.getElementById('sendBtn').disabled = true;
  addChatMsg('user', txt);
  document.getElementById('typingInd').classList.add('show'); document.getElementById('chatMsgs').scrollTop = 99999;
  const s = ALL_STOCKS.find(x => x.sym === curStock) || ALL_STOCKS[0];
  const ctx2 = `You are NeuralAI, expert Indian stock market AI. ${lang==='ta'?'Reply in Tamil (தமிழ்).':'Reply in English.'} Be concise (3-5 sentences). Use ₹ for prices. Bold key numbers with **. Currently viewing: ${curStock} at ₹${s.price.toFixed(2)} (${s.chgPct>0?'+':''}${s.chgPct}%), Signal: ${s.signal}, RSI: ${s.rsi}, Trend: ${s.trend}, Confidence: ${s.conf}%, Target: ₹${s.target}. NIFTY at 24,386.`;
  try {
    const res  = await fetch('https://api.anthropic.com/v1/messages', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ model:'claude-sonnet-4-20250514', max_tokens:1000, system:ctx2, messages:[{role:'user',content:txt}] }) });
    const data = await res.json();
    document.getElementById('typingInd').classList.remove('show');
    addChatMsg('bot', data.content?.[0]?.text || 'Unable to fetch AI response.');
  } catch {
    document.getElementById('typingInd').classList.remove('show');
    addChatMsg('bot', lang==='ta'
      ? `**${curStock}** ₹${s.price.toFixed(0)} விலையில் உள்ளது. AI சமிக்ஞை: **${s.signal}** (${s.conf}% நம்பிக்கை). RSI: ${s.rsi}. இலக்கு: ₹${s.target}.`
      : `**${curStock}** at ₹${s.price.toFixed(0)} · Signal: **${s.signal}** (${s.conf}% confidence) · Trend: ${s.trend} · RSI: ${s.rsi} · 7-day target: **₹${s.target}**`);
  }
  document.getElementById('sendBtn').disabled = false;
}
function quickChat(q)  { document.getElementById('chatInp').value = q; sendChat(); }
function handleChatKey(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } }

document.addEventListener('DOMContentLoaded', () => {
  const i = document.getElementById('chatInp');
  if (i) i.addEventListener('input', function () { this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 70) + 'px'; });
});

// ── TOAST ─────────────────────────────────────────────────────
let toastTmr;
function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `toast ${type} show`;
  clearTimeout(toastTmr); toastTmr = setTimeout(() => t.classList.remove('show'), 3500);
}

// ── AUTH TICKER ───────────────────────────────────────────────
setInterval(() => {
  atN  += (Math.random() - 0.49) * 15;
  atSe += (Math.random() - 0.51) * 25;
  const en = document.getElementById('atNifty'),   es = document.getElementById('atSensex');
  if (en) en.textContent = atN.toFixed(2);
  if (es) es.textContent = atSe.toFixed(2);
}, 2000);

// ── AUTO-LOGIN ────────────────────────────────────────────────
(function autoLogin() {
  const s = getSession();
  if (s) {
    appState.user = s;
    const saved    = JSON.parse(localStorage.getItem('nt_data_' + s.id) || '{}');
    appState.wallet    = saved.wallet    ?? 100000;
    appState.portfolio = saved.portfolio ?? [];
    document.getElementById('authPage').classList.add('hidden');
    document.getElementById('appPage').classList.add('show');
    initApp();
  }
})();
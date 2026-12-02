// HUD: every DOM panel (top bar, calendar strip, seed + harvest inventories,
// toolbelt, quest tracker, toasts, modals). The 3D side never touches the DOM;
// main.js calls hud.render(state) after any change.
import { CROPS, QUESTS, SEASONS, STAGE_NAMES, WEATHER, cropById, inSeason } from './config.js';

const $ = (id) => document.getElementById(id);
const coinFmt = (n) => `🪙 ${Math.round(n)}`;

export class Hud {
  constructor(callbacks) {
    this.cb = callbacks; // {onTool, onSeed, onSell, onShop, onEndDay, onStart, onResume, onMute, onCloseNight, onCloseMaster}
    this.wire();
  }

  wire() {
    $('btnSell').addEventListener('click', () => this.cb.onSell());
    $('btnShop').addEventListener('click', () => this.cb.onShop());
    $('btnEndDay').addEventListener('click', () => this.cb.onEndDay());
    $('btnStart').addEventListener('click', () => this.cb.onStart());
    $('btnResume').addEventListener('click', () => this.cb.onResume());
    $('btnRestart').addEventListener('click', () => this.cb.onStart());
    $('btnMute').addEventListener('click', () => this.cb.onMute());
    $('btnPause').addEventListener('click', () => this.cb.onPause());
    $('btnCloseShop').addEventListener('click', () => this.cb.onCloseShop());
    $('btnCloseNight').addEventListener('click', () => this.cb.onCloseNight());
    $('btnCloseMaster').addEventListener('click', () => this.cb.onCloseMaster());
    // Toolbelt buttons carry data-tool.
    document.querySelectorAll('[data-tool]').forEach((b) => {
      b.addEventListener('click', () => this.cb.onTool(b.dataset.tool));
    });
  }

  render(state) {
    const season = SEASONS[state.seasonIdx];
    const w = WEATHER[state.weather];
    $('coins').textContent = coinFmt(state.coins);
    $('dayLabel').textContent = `Hari ${state.day} / 7`;
    $('seasonLabel').textContent = `${season.name} · Tahun ${state.year}`;
    $('seasonLabel').style.background = season.color;
    $('weatherLabel').textContent = `${w.icon} ${w.label}`;
    $('yearLabel').textContent = `Hari ke-${state.dayCount + 1}`;
    this.renderCalendar(state);
    this.renderSeeds(state);
    this.renderHarvest(state);
    this.renderTools(state);
    this.renderQuests(state);
    $('muteLabel').textContent = state.muted ? '🔇' : '🔊';
  }

  renderCalendar(state) {
    const el = $('calendar');
    let html = '';
    for (let d = 1; d <= 7; d++) {
      const w = WEATHER[state.forecast[d - 1]];
      const cur = d === state.day ? ' cur' : '';
      const past = d < state.day ? ' past' : '';
      html += `<div class="cal-day${cur}${past}" title="Hari ${d}: ${w.label}"><span class="cal-ico">${w.icon}</span><span class="cal-num">${d}</span></div>`;
    }
    el.innerHTML = html;
    $('seasonTabs').innerHTML = SEASONS.map((s, i) =>
      `<span class="season-tab${i === state.seasonIdx ? ' cur' : ''}" style="--sc:${s.color}">${s.name}</span>`).join('');
  }

  renderSeeds(state) {
    $('seedList').innerHTML = CROPS.map((c) => {
      const n = state.seeds[c.id] ?? 0;
      const sel = state.tool === 'seed' && state.selectedSeed === c.id ? ' sel' : '';
      const inS = inSeason(c, SEASONS[state.seasonIdx].id);
      return `<button class="seed-row${sel}${n === 0 ? ' empty' : ''}" data-seed="${c.id}">
        <span class="seed-dot" style="background:#${c.fruit.toString(16).padStart(6, '0')}"></span>
        <span class="seed-name">${c.name}${inS ? ' ★' : ''}</span>
        <span class="seed-meta">${c.days} hr · ${c.seed}🪙</span>
        <span class="seed-count">×${n}</span>
      </button>`;
    }).join('');
    document.querySelectorAll('#seedList [data-seed]').forEach((b) => {
      b.addEventListener('click', () => this.cb.onSeed(b.dataset.seed));
    });
    $('seedHint').textContent = '★ = musimnya: tumbuh 2×, jual +50%';
  }

  renderHarvest(state) {
    const rows = CROPS.filter((c) => (state.harvest[c.id] ?? 0) > 0);
    $('harvestList').innerHTML = rows.length ? rows.map((c) => {
      const price = Math.round(c.sell * (inSeason(c, SEASONS[state.seasonIdx].id) ? 1.5 : 1));
      return `<div class="harv-row"><span class="seed-dot" style="background:#${c.fruit.toString(16).padStart(6, '0')}"></span>
        <span class="seed-name">${c.name}</span><span class="seed-count">×${state.harvest[c.id]}</span>
        <span class="seed-meta">${price}🪙/pcs</span></div>`;
    }).join('') : '<div class="empty-note">Belum ada panen.<br>Panen tanaman matang lalu jual di sini.</div>';
    let total = 0;
    for (const c of CROPS) total += (state.harvest[c.id] ?? 0) * Math.round(c.sell * (inSeason(c, SEASONS[state.seasonIdx].id) ? 1.5 : 1));
    $('sellValue').textContent = total > 0 ? `Jual semua: +${total}🪙` : '';
    $('btnSell').disabled = total === 0;
  }

  renderTools(state) {
    const tools = [
      ['water', '💧 Siram', 'Q'], ['hand', '✋ Panen', 'E'],
      ['shovel', '🪏 Sekop', 'X'], ['compost', `🌱 Kompos ×${state.compost}`, 'C'],
      ['fertilizer', `✨ Pupuk ×${state.fertilizer}`, 'V'],
    ];
    $('toolbelt').innerHTML = tools.map(([t, label, key]) =>
      `<button class="tool-btn${state.tool === t ? ' sel' : ''}" data-tool="${t}">${label} <kbd>${key}</kbd></button>`).join('')
      + `<button class="tool-btn shop" id="btnShop2">🛒 Toko <kbd>T</kbd></button>`
      + `<button class="tool-btn endday" id="btnEndDay2">🌙 Akhiri Hari <kbd>N</kbd></button>`;
    document.querySelectorAll('#toolbelt [data-tool]').forEach((b) => {
      b.addEventListener('click', () => this.cb.onTool(b.dataset.tool));
    });
    $('btnShop2').addEventListener('click', () => this.cb.onShop());
    $('btnEndDay2').addEventListener('click', () => this.cb.onEndDay());
    const seed = cropById(state.selectedSeed);
    $('toolHint').textContent = state.tool === 'seed'
      ? `Benih aktif: ${seed.name} — klik petak kosong untuk menanam`
      : { water: 'Kaleng siram aktif — klik petak untuk menyiram', hand: 'Tangan aktif — klik tanaman matang untuk panen', shovel: 'Sekop aktif — klik petak layu/kosong untuk membersihkan', compost: 'Kompos aktif — klik petak untuk menyuburkan tanah', fertilizer: 'Pupuk aktif — klik tanaman untuk mempercepat tumbuh' }[state.tool];
  }

  renderQuests(state) {
    $('questList').innerHTML = QUESTS.map((q, i) => {
      const done = state.quests[i].done;
      const active = !done && (i === 0 || state.quests[i - 1].done);
      return `<div class="quest${done ? ' done' : ''}${active ? ' active' : ''}">
        <span class="q-ico">${done ? '✅' : active ? '🎯' : '🔒'}</span>
        <span class="q-name">${q.name}</span>
        <span class="q-desc">${q.desc}</span>
        <span class="q-reward">+${q.reward}🪙</span></div>`;
    }).join('');
    const doneCount = state.quests.filter((q) => q.done).length;
    $('questCount').textContent = `${doneCount}/7`;
  }

  toast(msg, kind = '') {
    const t = document.createElement('div');
    t.className = `toast ${kind}`;
    t.textContent = msg;
    $('toasts').appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3200);
  }

  showPlotTip(state, i) {
    const plot = state.plots[i];
    const el = $('plotTip');
    if (!plot) { el.style.display = 'none'; return; }
    if (!plot.crop) {
      el.innerHTML = `Petak ${i + 1} — kosong<br>💧 ${Math.round(plot.moisture)}% · 🌱 kesuburan ${Math.round(plot.fertility)}%`;
    } else {
      const crop = cropById(plot.crop);
      el.innerHTML = `Petak ${i + 1} — ${crop.name} ${plot.wilted ? '(LAYU 🥀)' : ''}<br>${STAGE_NAMES[plot.stage]} · tumbuh ${Math.round(plot.progress * 100)}%<br>💧 ${Math.round(plot.moisture)}% · 🌱 ${Math.round(plot.fertility)}%`;
    }
    el.style.display = 'block';
  }
  hidePlotTip() { $('plotTip').style.display = 'none'; }

  showTitle() { $('titleScreen').style.display = 'flex'; $('pauseScreen').style.display = 'none'; }
  hideTitle() { $('titleScreen').style.display = 'none'; }
  showPause(show) { $('pauseScreen').style.display = show ? 'flex' : 'none'; }

  showNight(summary, state) {
    const lines = [];
    if (summary.rained) lines.push('🌧️ Hujan turun — semua petak tersiram gratis!');
    for (const g of summary.grew) lines.push(`🌱 ${g}`);
    for (const w of summary.wilted) lines.push(`🥀 ${w} layu karena musim dingin`);
    if (!lines.length) lines.push('Malam yang tenang. Tidak ada yang berubah di kebun.');
    if (summary.seasonChanged) lines.push(`🍂 Musim berganti: ${summary.newSeason}!`);
    $('nightBody').innerHTML = `<p class="night-head">Hari ${state.day} · ${SEASONS[state.seasonIdx].name} · Tahun ${state.year}</p>`
      + lines.map((l) => `<p>${l}</p>`).join('');
    $('nightModal').style.display = 'flex';
  }
  hideNight() { $('nightModal').style.display = 'none'; }

  showMaster(state) {
    $('masterBody').innerHTML = `<p>🏆 <b>${state.stats.harvested}</b> tanaman dipanen · <b>${state.stats.earned}</b> koin dihasilkan · <b>${state.dayCount}</b> hari berkebun</p>
      <p>Verdant Vale mekar karenamu. Kamu resmi <b>Master Gardener</b>!</p>`;
    $('masterModal').style.display = 'flex';
  }
  hideMaster() { $('masterModal').style.display = 'none'; }
}

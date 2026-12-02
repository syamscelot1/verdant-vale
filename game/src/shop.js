// The seed shop: buy seeds in packs, compost and fertilizer. Rendered into the
// shop modal; every button calls back into main.js so state stays in one place.
import { CROPS, SHOP, inSeason, SEASONS } from './config.js';

export class Shop {
  constructor(callbacks) {
    this.cb = callbacks; // {onBuySeed(id, n), onBuyItem(id, n)}
  }
  render(state) {
    const seasonId = SEASONS[state.seasonIdx].id;
    const seedRows = CROPS.map((c) => {
      const inS = inSeason(c, seasonId);
      return `<div class="shop-row">
        <span class="seed-dot" style="background:#${c.fruit.toString(16).padStart(6, '0')}"></span>
        <span class="shop-name">${c.name}${inS ? ' ★' : ''}</span>
        <span class="shop-desc">${c.desc}<br>${c.days} hari · jual ${c.sell}🪙${inS ? ' (+50% musim ini)' : ''}</span>
        <button data-buy-seed="${c.id}" data-n="1">1× ${c.seed}🪙</button>
        <button data-buy-seed="${c.id}" data-n="5">5× ${c.seed * 5}🪙</button>
      </div>`;
    }).join('');
    const itemRows = Object.values(SHOP).map((it) => `<div class="shop-row">
        <span class="seed-dot" style="background:#8a5a2e"></span>
        <span class="shop-name">${it.name}</span>
        <span class="shop-desc">${it.desc}</span>
        <button data-buy-item="${it.id}" data-n="1">1× ${it.price}🪙</button>
        <button data-buy-item="${it.id}" data-n="3">3× ${it.price * 3}🪙</button>
      </div>`).join('');
    document.getElementById('shopBody').innerHTML =
      `<h3>🌱 Benih</h3>${seedRows}<h3>🧺 Perawatan</h3>${itemRows}
       <p class="shop-note">★ = sedang musimnya: tumbuh 2× lebih cepat, harga jual +50%.</p>`;
    document.querySelectorAll('[data-buy-seed]').forEach((b) => {
      b.addEventListener('click', () => this.cb.onBuySeed(b.dataset.buySeed, Number(b.dataset.n)));
    });
    document.querySelectorAll('[data-buy-item]').forEach((b) => {
      b.addEventListener('click', () => this.cb.onBuyItem(b.dataset.buyItem, Number(b.dataset.n)));
    });
    document.getElementById('shopCoins').textContent = `Koinmu: 🪙 ${state.coins}`;
  }
  show(state) { this.render(state); document.getElementById('shopModal').style.display = 'flex'; }
  hide() { document.getElementById('shopModal').style.display = 'none'; }
}

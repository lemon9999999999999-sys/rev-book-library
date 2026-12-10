/* ===== التخزين المحلي ===== */
const Store = {
  key: 'warraq_v1',
  d: { fav: [], prog: {}, bm: {}, fs: 19, theme: 'paper', sound: true, night: false },
  load() { try { Object.assign(this.d, JSON.parse(localStorage.getItem(this.key) || '{}')); } catch (e) {} },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} }
};
Store.load();

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1800);
}

const Library = {
  filter: 'الكل', q: '',
  el: {},
  init() {
    ['grid', 'filters', 'search', 'empty', 'continueBox', 'gridTitle', 'btnTheme'].forEach(i => this.el[i] = document.getElementById(i));
    this.el.search.addEventListener('input', e => { this.q = e.target.value.trim().toLowerCase(); this.renderGrid(); });
    this.el.btnTheme.addEventListener('click', () => { Store.d.night = !Store.d.night; Store.save(); this.applyNight(); });
    this.applyNight();
    this.renderFilters(); this.renderGrid(); this.renderContinue();
  },
  applyNight() {
    document.body.classList.toggle('night', !!Store.d.night);
    this.el.btnTheme.textContent = Store.d.night ? '☀️' : '🌙';
  },
  pct(b) {
    const p = Store.d.prog[b.id];
    return p && p.total > 1 ? Math.round(((p.page + 1) / p.total) * 100) : 0;
  },
  coverHTML(b, cls) {
    return `<div class="cover ${b.lang === 'en' ? 'en' : ''} ${cls || ''}" style="background:linear-gradient(155deg,${b.colors[0]},${b.colors[1]})">
      <div class="c-emoji">${b.emoji}</div><div class="c-title">${b.title}</div><div class="c-auth">${b.author}</div></div>`;
  },
  renderFilters() {
    const cats = ['الكل', '❤️ المفضلة', ...new Set(BOOKS.map(b => b.cat)), 'عربي', 'English'];
    this.el.filters.innerHTML = cats.map(c => `<button class="chip ${c === this.filter ? 'on' : ''}" data-c="${c}">${c}</button>`).join('');
    this.el.filters.querySelectorAll('.chip').forEach(btn => btn.addEventListener('click', () => {
      this.filter = btn.dataset.c; this.renderFilters(); this.renderGrid();
    }));
  },
  list() {
    return BOOKS.filter(b => {
      if (this.filter === '❤️ المفضلة' && !Store.d.fav.includes(b.id)) return false;
      if (this.filter === 'عربي' && b.lang !== 'ar') return false;
      if (this.filter === 'English' && b.lang !== 'en') return false;
      if (!['الكل', '❤️ المفضلة', 'عربي', 'English'].includes(this.filter) && b.cat !== this.filter) return false;
      if (this.q && !(b.title + ' ' + b.author + ' ' + b.desc).toLowerCase().includes(this.q)) return false;
      return true;
    });
  },
  renderGrid() {
    const items = this.list();
    this.el.gridTitle.textContent = this.filter === 'الكل' ? 'كل الكتب' : this.filter;
    this.el.empty.classList.toggle('hidden', items.length > 0);
    this.el.grid.innerHTML = items.map((b, i) => {
      const fav = Store.d.fav.includes(b.id), p = this.pct(b);
      const pages = b.chapters.reduce((n, c) => n + c.text.length, 0);
      return `<div class="item" style="animation-delay:${i * 60}ms" data-id="${b.id}">
        <button class="fav ${fav ? 'on' : ''}" data-fav="${b.id}" aria-label="مفضلة">${fav ? '♥' : '♡'}</button>
        ${this.coverHTML(b)}
        <div class="meta"><b>${b.cat}</b><span>${p ? p + '٪' : '⏱ ' + Math.max(1, Math.round(pages / 900)) + ' د'}</span></div>
        ${p ? `<div class="pbar" style="background:var(--line)"><i style="width:${p}%;background:var(--accent)"></i></div>` : ''}
      </div>`;
    }).join('');
    this.el.grid.querySelectorAll('.item').forEach(it => it.addEventListener('click', e => {
      const f = e.target.closest('[data-fav]');
      if (f) { e.stopPropagation(); this.toggleFav(f.dataset.fav); return; }
      Reader.open(it.dataset.id);
    }));
  },
  toggleFav(id) {
    const i = Store.d.fav.indexOf(id);
    if (i >= 0) { Store.d.fav.splice(i, 1); toast('أُزيل من المفضلة'); } else { Store.d.fav.push(id); toast('أُضيف إلى المفضلة ❤️'); }
    Store.save(); this.renderGrid();
  },
  renderContinue() {
    const ids = Object.keys(Store.d.prog).sort((a, b) => (Store.d.prog[b].t || 0) - (Store.d.prog[a].t || 0));
    const b = BOOKS.find(x => x.id === ids[0]);
    if (!b) { this.el.continueBox.classList.add('hidden'); return; }
    const p = this.pct(b);
    this.el.continueBox.classList.remove('hidden');
    this.el.continueBox.innerHTML = `<div class="cover mini" style="background:linear-gradient(155deg,${b.colors[0]},${b.colors[1]});justify-content:center;padding:4px"><div class="c-emoji" style="font-size:30px;margin:0">${b.emoji}</div></div>
      <div class="info"><small>تابع القراءة</small><b>${b.title}</b><div class="bar"><i style="width:${p}%"></i></div></div>
      <button class="btn" id="btnCont">تابع</button>`;
    document.getElementById('btnCont').onclick = () => Reader.open(b.id);
  }
};
document.addEventListener('DOMContentLoaded', () => Library.init());

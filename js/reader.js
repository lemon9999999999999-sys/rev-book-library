/* القارئ: فتح الكتاب + تقليب الصفحات بالسحب */
const Reader = {
  book: null, pages: [], cur: 0, busy: false, dir: 0, s: 1, rtl: true,
  drag: null, audio: null,

  $(id) { return document.getElementById(id); },

  init() {
    this.stage = this.$('stage'); this.bookEl = this.$('book');
    this.leaf = this.$('leaf'); this.under = this.$('pageUnder'); this.shade = this.$('shade');
    this.root = this.$('reader');
    this.stage.addEventListener('pointerdown', e => this.down(e));
    this.stage.addEventListener('pointermove', e => this.move(e));
    this.stage.addEventListener('pointerup', e => this.up(e));
    this.stage.addEventListener('pointercancel', e => this.up(e, true));
    document.addEventListener('keydown', e => {
      if (!this.root.classList.contains('active')) return;
      if (e.key === 'ArrowLeft') this.auto(this.rtl ? 1 : -1);
      if (e.key === 'ArrowRight') this.auto(this.rtl ? -1 : 1);
      if (e.key === 'Escape') this.close();
    });
    let rt; window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (this.book && this.root.classList.contains('active')) this.repaginate(); }, 300);
    });
  },

  async open(id) {
    const b = BOOKS.find(x => x.id === id); if (!b) return;
    this.book = b; this.rtl = b.dir === 'rtl'; this.s = this.rtl ? 1 : -1;
    document.getElementById('library').classList.remove('active');
    this.root.classList.add('active');
    this.root.classList.remove('ui-hidden');
    this.bookEl.className = 'book ' + (this.rtl ? 'rtl' : 'ltr');
    this.bookEl.style.direction = b.dir;
    this.$('slider').style.direction = b.dir;
    this.$('rTitle').textContent = b.title;
    this.applySettings();
    const p = Store.d.prog[id];
    this.leaf.innerHTML = '<div class="page" style="display:grid;place-items:center;color:var(--pmute)">…</div>';
    try { await Promise.race([Promise.all([document.fonts.load('20px Amiri'), document.fonts.load('20px Lora')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    this.paginate(p ? p.frac : 0);
    window.scrollTo(0, 0);
  },

  paginate(frac) {
    this.pages = Pager.build(this.book, this.bookEl);
    const sl = this.$('slider'); sl.max = this.pages.length;
    this.cur = Math.max(0, Math.min(this.pages.length - 1, Math.round((frac || 0) * (this.pages.length - 1))));
    this.show();
  },
  repaginate() { this.paginate(this.cur / Math.max(1, this.pages.length - 1)); },

  marked(i) { return (Store.d.bm[this.book.id] || []).includes(i); },
  render(i) { return Pager.html(this.pages, i, this.book, this.marked(i)); },

  show() {
    this.leaf.style.transition = 'none'; this.leaf.style.transform = 'none'; this.leaf.style.filter = 'none';
    this.shade.style.transition = 'none'; this.shade.style.opacity = 0;
    this.leaf.innerHTML = this.render(this.cur);
    this.under.innerHTML = '';
    this.$('slider').value = this.cur + 1;
    this.$('pageNo').textContent = (this.cur + 1) + ' / ' + this.pages.length;
    this.$('rBookmark').style.opacity = this.marked(this.cur) ? 1 : .55;
    const t = this.pages.length > 1 ? this.cur / (this.pages.length - 1) : 0;
    Store.d.prog[this.book.id] = { page: this.cur, total: this.pages.length, frac: t, t: Date.now() };
    Store.save();
  },

  /* ---- ميكانيكا الورقة ---- */
  begin(dir) {
    const n = this.cur + dir;
    if (n < 0 || n >= this.pages.length) return false;
    this.dir = dir;
    this.leaf.innerHTML = this.render(dir === 1 ? this.cur : n);
    this.under.innerHTML = this.render(dir === 1 ? n : this.cur);
    this.leaf.style.transition = 'none'; this.shade.style.transition = 'none';
    return true;
  },
  apply(q) {
    q = Math.max(0, Math.min(1, q));
    this.leaf.style.transform = `perspective(1600px) rotateY(${this.s * q * 110}deg)`;
    this.leaf.style.filter = `brightness(${1 - .3 * q})`;
    this.shade.style.opacity = Math.sin(Math.PI * Math.min(1, q * 1.2)) * .55;
    this.q = q;
  },
  finish(commit) {
    const target = this.dir === 1 ? (commit ? 1 : 0) : (commit ? 0 : 1);
    this.busy = true;
    this.leaf.style.transition = 'transform .38s cubic-bezier(.3,.7,.3,1), filter .38s';
    this.shade.style.transition = 'opacity .38s';
    if (commit) this.swish();
    this.apply(target);
    setTimeout(() => {
      if (commit) this.cur += this.dir;
      this.show(); this.busy = false; this.dir = 0;
    }, 400);
  },
  auto(dir) {
    if (this.busy || !this.begin(dir)) return;
    this.apply(dir === 1 ? 0 : 1);
    this.leaf.getBoundingClientRect();
    requestAnimationFrame(() => this.finish(true));
  },
  jump(i) { this.cur = Math.max(0, Math.min(this.pages.length - 1, i)); this.show(); },

  /* ---- اللمس ---- */
  down(e) {
    if (this.busy) return;
    this.drag = { x: e.clientX, y: e.clientY, t: Date.now(), moved: false, lx: e.clientX, lt: Date.now(), v: 0, target: e.target };
    try { this.stage.setPointerCapture(e.pointerId); } catch (_) {}
  },
  move(e) {
    const d = this.drag; if (!d || this.busy) return;
    const dx = e.clientX - d.x, W = this.bookEl.clientWidth;
    const f = dx * (this.rtl ? 1 : -1) / W;      // موجب = للأمام
    if (!d.moved) {
      if (Math.abs(dx) < 8) return;
      if (!this.begin(f > 0 ? 1 : -1)) { d.moved = false; this.drag = null; return; }
      d.moved = true; this.root.classList.add('ui-hidden');
    }
    const now = Date.now();
    d.v = ((e.clientX - d.lx) * (this.rtl ? 1 : -1)) / Math.max(1, now - d.lt); d.lx = e.clientX; d.lt = now;
    this.apply(this.dir === 1 ? f : 1 + f);
  },
  up(e, cancel) {
    const d = this.drag; this.drag = null; if (!d) return;
    if (d.moved && this.dir) {
      const flip = this.dir === 1 ? this.q : 1 - this.q;
      this.finish(flip > .3 || (d.v * this.dir > .5 && flip > .05));
      return;
    }
    if (cancel || Date.now() - d.t > 500) return;
    const act = d.target.closest && d.target.closest('[data-act]');
    if (act) { this.act(act.dataset.act); return; }
    const r = this.bookEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    const edgeFree = this.rtl ? x < .28 : x > .72, edgeHinge = this.rtl ? x > .72 : x < .28;
    if (edgeFree) this.auto(1); else if (edgeHinge) this.auto(-1);
    else this.root.classList.toggle('ui-hidden');
  },
  act(a) { if (a === 'home') this.close(); if (a === 'restart') this.jump(0); },

  swish() {
    if (!Store.d.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.audio = this.audio || new AC();
      const c = this.audio, len = c.sampleRate * .22, buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2) * Math.sin(i / len * Math.PI);
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .28;
      src.connect(f); f.connect(g); g.connect(c.destination); src.start();
    } catch (e) {}
  },

  close() {
    this.root.classList.remove('active');
    document.getElementById('library').classList.add('active');
    Library.renderGrid(); Library.renderContinue(); window.scrollTo(0, 0);
  }
};
document.addEventListener('DOMContentLoaded', () => Reader.init());

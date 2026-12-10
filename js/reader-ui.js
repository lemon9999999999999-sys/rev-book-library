/* واجهة القارئ: الإعدادات، الفهرس، العلامات المرجعية */
Reader.applySettings = function () {
  const r = this.root;
  r.classList.remove('paper', 'sepia', 'dark');
  r.classList.add(Store.d.theme);
  r.style.setProperty('--fs', Store.d.fs + 'px');
  document.querySelectorAll('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === Store.d.theme));
  this.$('soundBtn').textContent = Store.d.sound ? 'تشغيل' : 'إيقاف';
  this.$('soundBtn').classList.toggle('on', !!Store.d.sound);
};

Reader.openSheet = function (id) {
  if (id === 'sheetToc') this.fillToc();
  this.$(id).classList.remove('hidden');
};

Reader.fillToc = function () {
  const toc = this.$('tocList'), bm = this.$('bmList');
  const firsts = this.pages.map((p, i) => p.first ? i : -1).filter(i => i >= 0);
  toc.innerHTML = this.book.chapters.map((c, i) =>
    `<button data-go="${firsts[i] || 0}"><span>${c.title}</span><small>${(firsts[i] || 0) + 1}</small></button>`).join('');
  const marks = (Store.d.bm[this.book.id] || []).slice().sort((a, b) => a - b);
  bm.innerHTML = marks.length
    ? marks.map(i => `<button data-go="${i}"><span>🔖 ${this.book.lang === 'ar' ? 'صفحة' : 'Page'} ${i + 1}</span><small>${this.book.chapters[this.pages[i] && this.pages[i].ch != null ? this.pages[i].ch : 0].title}</small></button>`).join('')
    : `<div class="none">${this.book.lang === 'ar' ? 'لا توجد علامات بعد. اضغط 🔖 أثناء القراءة.' : 'No bookmarks yet.'}</div>`;
  document.querySelectorAll('#tocList button,#bmList button').forEach(b => b.onclick = () => {
    this.jump(+b.dataset.go); this.$('sheetToc').classList.add('hidden');
  });
};

Reader.toggleBookmark = function () {
  const id = this.book.id, list = Store.d.bm[id] = Store.d.bm[id] || [];
  const p = this.pages[this.cur];
  if (!p || p.t !== 'text') { toast('لا يمكن وضع علامة هنا'); return; }
  const k = list.indexOf(this.cur);
  if (k >= 0) { list.splice(k, 1); toast('أُزيلت العلامة'); } else { list.push(this.cur); toast('تمت إضافة علامة 🔖'); }
  Store.save(); this.show();
};

document.addEventListener('DOMContentLoaded', () => {
  const R = Reader, $ = id => document.getElementById(id);
  $('rBack').onclick = () => R.close();
  $('rMenu').onclick = () => R.openSheet('sheetSettings');
  $('rToc').onclick = () => R.openSheet('sheetToc');
  $('rBookmark').onclick = () => R.toggleBookmark();
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.sheet').classList.add('hidden'));
  document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s) s.classList.add('hidden'); }));
  const setFs = d => {
    Store.d.fs = Math.max(14, Math.min(30, Store.d.fs + d)); Store.save(); R.applySettings(); R.repaginate();
  };
  $('fPlus').onclick = () => setFs(2);
  $('fMinus').onclick = () => setFs(-2);
  document.querySelectorAll('#themeSeg button').forEach(b => b.onclick = () => { Store.d.theme = b.dataset.t; Store.save(); R.applySettings(); });
  $('soundBtn').onclick = () => { Store.d.sound = !Store.d.sound; Store.save(); R.applySettings(); };
  const sl = $('slider');
  sl.addEventListener('input', () => { R.jump(+sl.value - 1); });
});

/* تقسيم الكتاب إلى صفحات حسب حجم الشاشة وحجم الخط، وبناء HTML كل صفحة */
const Pager = {
  build(book, bookEl) {
    const m = document.createElement('div');
    m.className = 'page'; m.style.visibility = 'hidden';
    m.innerHTML = '<div class="page-text" style="overflow:hidden"></div>';
    bookEl.appendChild(m);
    const tx = m.firstChild;
    tx.style.height = (m.clientHeight - 70 - 6) + 'px';
    const over = () => tx.scrollHeight > tx.clientHeight + 1;
    const pages = [{ t: 'cover' }];
    const para = (words, cont) => `<p${cont ? ' class="noind"' : ''}>${words.join(' ')}</p>`;

    book.chapters.forEach((ch, ci) => {
      let cur = `<h2>${ch.title}</h2>`;
      let chStart = true;
      ch.text.split(/\n\s*\n/).forEach(p => {
        const words = p.trim().split(/\s+/);
        let buf = [], cont = false;
        for (const w of words) {
          tx.innerHTML = cur + para([...buf, w], cont);
          if (over() && (buf.length || cur)) {
            if (buf.length) cur += para(buf, cont);
            pages.push({ t: 'text', html: cur, ch: ci, first: chStart });
            chStart = false; cur = ''; buf = [w]; cont = true;
          } else buf.push(w);
        }
        cur += para(buf, cont);
      });
      pages.push({ t: 'text', html: cur, ch: ci, first: chStart });
    });
    pages.push({ t: 'end' });
    bookEl.removeChild(m);
    return pages;
  },

  html(pages, i, book, marked) {
    const p = pages[i];
    if (!p) return '';
    if (p.t === 'cover') {
      return `<div class="page cover-page" style="background:linear-gradient(155deg,${book.colors[0]},${book.colors[1]})">
        <div class="cp-emoji">${book.emoji}</div><h1>${book.title}</h1>
        <div class="cp-auth">${book.author}</div>
        <div class="cp-hint">${book.lang === 'ar' ? 'اسحب بإصبعك لقلب الصفحة ←' : 'Swipe to turn the page →'}</div></div>`;
    }
    if (p.t === 'end') {
      const ar = book.lang === 'ar';
      return `<div class="page end-page"><div class="big">🌟</div><b>${ar ? 'انتهى الكتاب' : 'The End'}</b>
        <div style="color:var(--pmute);font-size:14px">${ar ? 'نرجو أن تكون قد استمتعت بالقراءة' : 'We hope you enjoyed it'}</div>
        <button class="btn" data-act="restart" style="margin-top:14px">${ar ? 'من البداية' : 'Read again'}</button>
        <button class="btn" data-act="home" style="background:transparent;color:var(--pink);border:1px solid var(--pmute)">${ar ? 'العودة للمكتبة' : 'Back to library'}</button></div>`;
    }
    return `<div class="page">${marked ? '<div class="bm-ribbon"></div>' : ''}
      <div class="page-text">${p.html}</div><div class="page-foot">${i} · ${pages.length - 2}</div></div>`;
  }
};

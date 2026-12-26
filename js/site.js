/* MELT VERSE ― サイト共通のスクリプト
   1. トップ：大きなポスターの切り替え、NEW / WORLD の並べ替え
   2. プロットページ：タブ、キャラクター、キャラクター画像の切り替え
   3. MINI CD：お店の切り替え
   4. 画像の拡大表示 */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  // 並んだボタンのうち、押された1つだけを「選択中」にする
  const press = (buttons, on) => buttons.forEach((b) => b.setAttribute('aria-pressed', b === on));

  // 「漢字《かな》」と書いた文字を、フリガナつきにする。漢字以外に付けるときは「｜文字《かな》」
  const withRuby = (text) => {
    const out = [];
    let at = 0;
    for (const m of text.matchAll(/(?:｜([^｜《》]+)|([\p{Script=Han}々〆ヶ]+))《([^《》]+)》/gu)) {
      const ruby = document.createElement('ruby');
      const rt = document.createElement('rt');
      rt.textContent = m[3];
      ruby.append(m[1] || m[2], rt);
      out.push(text.slice(at, m.index), ruby);
      at = m.index + m[0].length;
    }
    return [...out, text.slice(at)];
  };

  /* ============ 1. トップ ============ */
  const hero = $('.hero');
  if (hero) {
    const picks = $$('.hero-picks button');
    picks.forEach((b) => b.addEventListener('click', () => {
      const card = $(`.plot-card[href="${b.dataset.plot}"]`);
      const title = $('h2', hero);
      const poster = $('.hero-poster img', hero);
      title.replaceChildren(...withRuby(card.dataset.title));
      $('p', hero).replaceChildren(...withRuby(card.dataset.desc));
      poster.src = b.dataset.poster;
      poster.alt = card.dataset.title.replace(/｜|《[^》]*》/g, '');
      $('.hero-read', hero).href = b.dataset.plot;
      $('.hero-talk', hero).href = card.dataset.zeta;
      press(picks, b);
    }));
  }

  const list = $('#plotList');
  if (list) {
    // WORLDの見出しと並び順。作品側は data-world="…" で、どのグループかを決める
    const WORLDS = [
      ['verdigris', 'VERDIGRIS'],
      ['dragon', 'DRAGON RIDER'],
      ['moros', 'MOROS'],
      ['realms', 'THREE REALMS'],
      ['standalone', 'STANDALONE'],
    ];
    const cards = $$('.plot-card', list);
    const group = (name, items) => {
      const sec = document.createElement('section');
      sec.className = 'plot-group';
      if (name) {
        const h = document.createElement('h3');
        h.className = 'title';
        const n = document.createElement('span');
        n.textContent = `${items.length}作品`;
        h.append(name, n);
        sec.append(h);
      }
      const grid = document.createElement('div');
      grid.className = 'plot-grid';
      grid.append(...items);
      sec.append(grid);
      return sec;
    };
    const buttons = $$('#plotSort button');
    buttons.forEach((b) => b.addEventListener('click', () => {
      press(buttons, b);
      list.replaceChildren(...(b.dataset.sort === 'world'
        ? WORLDS.map(([key, name]) => group(name, cards.filter((c) => c.dataset.world === key)))
        : [group('', cards)]));
    }));
  }

  /* ============ 2. プロットページ ============ */
  const tabs = $$('.tabs button');
  const showTab = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showTab(t));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) showTab(tabs[(i + step + tabs.length) % tabs.length], true);
    });
  });

  const people = $$('.char-nav button');
  people.forEach((b) => b.addEventListener('click', () => {
    press(people, b);
    $$('.char').forEach((c) => { c.hidden = c.id !== b.dataset.char; });
  }));

  $$('.char-pic').forEach((pic) => {
    const main = $('.char-main img', pic);
    const more = $$('.char-more button', pic);
    more.forEach((b) => b.addEventListener('click', () => {
      press(more, b);
      main.src = $('img', b).getAttribute('src');
    }));
  });

  /* ============ 3. MINI CD ============ */
  const shops = $$('.shops button');
  shops.forEach((b) => b.addEventListener('click', () => {
    press(shops, b);
    const d = b.dataset;
    $('#shopItem').textContent = d.item;
    $('#shopJan').textContent = d.jan;
    $('#sizeCard').textContent = d.card;
    $('#sizeBack').textContent = d.back;
    $$('.size-disc').forEach((e) => { e.textContent = d.disc; });
    $$('.pdf-row a').forEach((a) => {
      a.href = `print/${a.dataset.song}-${d.shop}.pdf`;
      a.setAttribute('aria-label', `${a.dataset.name}のPDF（${b.textContent.trim()}用）`);
    });
  }));

  /* ============ 4. 画像の拡大表示 ============ */
  const zooms = $$('.gallery button, .char-main');
  if (zooms.length) {
    const box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', '画像の拡大表示');
    const icon = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="${d}"/></svg>`;
    box.innerHTML = `<img alt="">
      <button type="button" class="lightbox-close" aria-label="閉じる">${icon('M5 5l14 14M19 5L5 19')}</button>
      <button type="button" class="lightbox-prev" aria-label="前の画像">${icon('M15 4l-8 8 8 8')}</button>
      <button type="button" class="lightbox-next" aria-label="次の画像">${icon('M9 4l8 8-8 8')}</button>
      <span class="lightbox-count"></span>`;
    document.body.append(box);
    const img = $('img', box);
    let set = [];
    let at = 0;
    const show = (i) => {
      at = (i + set.length) % set.length;
      img.src = set[at].src;
      img.alt = set[at].alt;
      $('.lightbox-count', box).textContent = `${at + 1} / ${set.length}`;
      $$('.lightbox-prev, .lightbox-next, .lightbox-count', box).forEach((e) => { e.hidden = set.length < 2; });
    };
    zooms.forEach((b) => b.addEventListener('click', () => {
      // 同じギャラリー（または同じキャラクター）の画像を、前後に送れるようにする
      const pic = b.closest('.char-pic');
      const thumbs = pic ? $$('.char-more img', pic) : $$('button img', b.closest('.gallery'));
      const mine = $('img', b);
      set = thumbs.length ? thumbs : [mine];
      show(Math.max(0, set.findIndex((x) => x.src === mine.src)));
      box.showModal();
    }));
    $('.lightbox-close', box).addEventListener('click', () => box.close());
    $('.lightbox-prev', box).addEventListener('click', () => show(at - 1));
    $('.lightbox-next', box).addEventListener('click', () => show(at + 1));
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
  }
})();

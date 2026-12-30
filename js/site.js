/* MELT VERSE ― サイト共通のスクリプト
   1. トップ：大きなポスターの切り替え、NEW / WORLD の並べ替え
   2. プロットページ：タブ、キャラクター、キャラクター画像の切り替え
   3. MUSIC：曲を選ぶ棚、MINI CDのPDFボタン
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
  // 横に流れる列を、選んだものが真ん中に来るように動かす
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const center = (row, el) => row.scrollTo({
    left: el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2,
    behavior: calm.matches ? 'auto' : 'smooth',
  });

  const hero = $('.hero');
  if (hero) {
    const WAIT = 6000; // 自動で切り替わる間隔（ミリ秒）
    const plots = $$('.plot-card').map((card) => ({
      ...card.dataset,
      href: card.getAttribute('href'),
      thumb: $('img', card).getAttribute('src'),
      poster: $('img', card).getAttribute('src').replace('/web/', '/large/'),
      name: card.dataset.title.replace(/｜|《[^》]*》/g, ''),
    }));
    const row = $('.hero-picks', hero);
    const picks = plots.map((p, i) => {
      const b = document.createElement('button');
      const img = document.createElement('img');
      b.type = 'button';
      b.setAttribute('aria-label', p.name);
      b.addEventListener('click', () => { setAuto(false); show(i); });
      img.alt = '';
      img.loading = 'lazy';
      img.src = p.thumb;
      b.append(img);
      return b;
    });
    row.append(...picks);

    const frame = $('.hero-poster', hero);
    const autoButton = $('.hero-auto', hero);
    let at = 0;
    let timer;

    const mark = () => {
      press(picks, picks[at]);
      $('.hero-pos', hero).textContent = `${at + 1} / ${plots.length}`;
    };

    async function show(i) {
      i = (i + plots.length) % plots.length;
      if (i === at) return;
      at = i;
      const p = plots[i];
      $('h2', hero).replaceChildren(...withRuby(p.title));
      $('p', hero).replaceChildren(...withRuby(p.desc));
      $('.hero-read', hero).href = p.href;
      $('.hero-talk', hero).href = p.zeta;
      mark();
      center(row, picks[i]);

      // 新しいポスターは、読み込めてから前のポスターの上に重ねる
      const img = new Image();
      img.alt = p.name;
      img.className = 'is-new';
      img.src = p.poster;
      try { await img.decode(); } catch { img.src = p.thumb; }
      if (at !== i) return;
      const old = $$('img', frame);
      old.slice(0, -1).forEach((e) => e.remove());
      old.at(-1).alt = '';
      frame.append(img);
      if (timer) new Image().src = plots[(i + 1) % plots.length].poster;
    }

    function setAuto(on) {
      clearInterval(timer);
      timer = on ? setInterval(() => {
        // 別のタブを見ている間や、ポスターより下を読んでいる間は切り替えない
        if (!document.hidden && hero.getBoundingClientRect().bottom > 0) show(at + 1);
      }, WAIT) : 0;
      autoButton.setAttribute('aria-label', on ? '自動の切り替えを止める' : '自動で切り替える');
      $('path', autoButton).setAttribute('d', on ? 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z' : 'M7 3.5v17l14-8.5z');
    }

    $('.hero-prev', hero).addEventListener('click', () => { setAuto(false); show(at - 1); });
    $('.hero-next', hero).addEventListener('click', () => { setAuto(false); show(at + 1); });
    autoButton.addEventListener('click', () => setAuto(!timer));
    mark();
    setAuto(!calm.matches); // 動きを減らす設定の端末では、はじめから止めておく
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

  /* ============ 3. MUSIC ============ */
  const shelf = $('.shelf');
  if (shelf) {
    const row = $('.shelf-list', shelf);
    const songs = $$('button', row);
    const more = $('.shelf-more', shelf);
    const open = (on) => {
      shelf.classList.toggle('is-all', on);
      more.setAttribute('aria-expanded', on);
      more.textContent = on ? '閉じる' : `すべて見る（${songs.length}曲）`;
    };
    more.addEventListener('click', () => open(!shelf.classList.contains('is-all')));
    // 曲が選ばれたら、一覧を閉じてその曲を見せる（LISTENでは music.js が知らせてくる）
    shelf.addEventListener('songpick', (e) => {
      press(songs, e.detail);
      open(false);
      center(row, e.detail);
    });

    // MINI CD：選んだ曲に合わせて、お店ごとのPDFボタンを入れ替える
    const title = $('#pdfTitle');
    if (title) {
      const copyTitle = $('#copyTitle');
      const copyNote = $('#copyNote');
      const copyHint = copyNote.textContent;
      songs.forEach((b) => b.addEventListener('click', () => {
        const name = $('span', b).textContent;
        title.textContent = name;
        $$('.shop').forEach((shop) => {
          const file = `print/${b.dataset.song}-${shop.dataset.shop}.pdf`;
          const label = `${name} ${shop.dataset.name}のPDFを`;
          const save = $('.shop-save', shop);
          $('.shop-head img', shop).src = `images/print/${b.dataset.song}-${shop.dataset.shop}.jpg`;
          // サムネと「表示」ボタンは、どちらもPDFを開く
          $$('.shop-view', shop).forEach((a) => { a.href = file; });
          $('.btn.shop-view', shop).setAttribute('aria-label', `${label}表示`);
          save.href = file;
          save.download = `${name}_${shop.dataset.name}.pdf`;
          save.setAttribute('aria-label', `${label}ダウンロード`);
        });
        copyTitle.textContent = name;
        copyNote.textContent = copyHint;
        shelf.dispatchEvent(new CustomEvent('songpick', { detail: b }));
      }));

      // NFC：選んでいる曲のSUNOのリンクをコピーする。できなかったら、リンクをそのまま見せる
      $$('.copy button').forEach((b) => b.addEventListener('click', async () => {
        const id = songs.find((s) => s.getAttribute('aria-pressed') === 'true').dataset.song;
        const song = SONGS.find((s) => s.id === id);
        const { name, suno } = song.versions.find((v) => v.name === b.dataset.version);
        try {
          await navigator.clipboard.writeText(suno);
          copyNote.textContent = `${song.title}（${name}）のリンクをコピーしました。`;
        } catch {
          copyNote.textContent = suno;
        }
      }));

      // iPhone・iPadのSafariは、PDFだと「ダウンロード」でも表示してしまう。
      // そこで、先に読み込んでから「ただのファイル」として渡し、保存させる
      const isAppleSafari = () => (/iP(hone|ad|od)/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
        && /Version\/.+Safari/.test(navigator.userAgent);
      $$('.shop-save').forEach((save) => save.addEventListener('click', async (e) => {
        if (!isAppleSafari()) return;
        e.preventDefault();
        if (save.dataset.busy) return;
        save.dataset.busy = '1';
        const { href, download } = save; // 待つ間に別の曲が選ばれても、押したときの曲を保存する
        const text = save.firstChild;
        text.data = '準備中…';
        try {
          const res = await fetch(href);
          if (!res.ok) throw new Error(res.status);
          const url = URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'application/octet-stream' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = download;
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
        } catch {
          location.href = href; // うまくいかないときは、これまでどおり表示する
        }
        text.data = 'ダウンロード';
        delete save.dataset.busy;
      }));
    }
  }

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

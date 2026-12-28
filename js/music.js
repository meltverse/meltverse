/* MELT VERSE ― MUSICページの再生。曲のデータは songs.js にある。
   music.html#cage や music.html#deadlock-metal のように開くと、その曲が選ばれる。 */
(() => {
  const $ = (id) => document.getElementById(id);
  const audio = new Audio();
  audio.preload = 'metadata';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const PLAY = 'M7 3.5v17l14-8.5z';
  const PAUSE = 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z';
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const pad = (n, len) => String(n).padStart(len, '0');

  const tracks = Array.from(document.querySelectorAll('.shelf-list button'));
  const versions = Array.from($('versions').children);
  let song;      // 選んでいる曲
  let version;   // ORIGINAL か METAL
  let lines = []; // 歌詞のボタン（空の行はのぞく）
  let current = -1;
  let timer;

  const say = (text) => { $('musicMsg').textContent = text; $('musicMsg').hidden = !text; };

  function load(songId, versionIndex) {
    audio.pause();
    song = SONGS.find((s) => s.id === songId);
    version = song.versions[versionIndex];
    // DEADLOCKは、ORIGINALとMETALで歌詞もプロットも違う
    const info = { ...song, ...version };
    const no = info.plot;

    $('disc').src = `images/music/disc-${version.file}.webp`;
    $('cover').src = `images/music/jacket-${version.file}.jpg`;
    $('cover').alt = `${song.title} ジャケット`;
    $('songTitle').textContent = song.title;
    $('suno').href = version.suno;
    $('story').href = `plot-${pad(no, 2)}.html`;
    $('storyBg').src = `images/plot_${pad(no, 3)}/web/worldimage.jpg`;
    $('storyPoster').src = `images/plot_images/web/plot_${pad(no, 3)}.jpg`;
    $('storyTitle').textContent = info.plotTitle;
    $('storyQuote').textContent = info.quote;
    versions.forEach((b, i) => b.setAttribute('aria-pressed', i === versionIndex));
    document.querySelector('.shelf').dispatchEvent(new CustomEvent('songpick', {
      detail: tracks.find((b) => b.dataset.song === songId),
    }));

    lines = [];
    let gap = false;
    info.lyrics.forEach((text) => {
      if (!text) { gap = true; return; }
      const b = document.createElement('button');
      const at = version.times[lines.length];
      b.type = 'button';
      b.textContent = text;
      b.classList.toggle('is-verse', gap);
      b.addEventListener('click', () => { seekTo(at); play(); });
      lines.push(b);
      gap = false;
    });
    $('lyrics').replaceChildren(...lines);
    $('lyrics').scrollTop = 0;

    current = -1;
    say('');
    $('total').textContent = '-:--';
    audio.src = `audio/${version.file}.m4a`;
    showState(); // 曲を替えたときは pause の知らせが来ないので、ここで表示を合わせる
    update();
  }

  function update() {
    const t = audio.currentTime || 0;
    $('now').textContent = clock(t);
    $('seek').value = audio.duration ? Math.round((t / audio.duration) * 1000) : 0;
    let i = -1;
    while (i + 1 < lines.length && version.times[i + 1] <= t + 0.12) i++;
    if (i === current) return;
    current = i;
    lines.forEach((b, n) => b.classList.toggle('is-on', n === i));
    const b = lines[Math.max(0, i)];
    const box = $('lyrics');
    box.scrollTo({ top: b.offsetTop - box.clientHeight / 2 + b.offsetHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }

  function seekTo(t) {
    audio.currentTime = t;
    update();
  }

  function play() {
    say('');
    audio.play().catch((e) => {
      // 読み込み中に別の曲へ切り替えたときは、失敗ではない
      if (e.name !== 'AbortError') say('再生できませんでした。もう一度押してください。');
    });
  }

  function showState() {
    const on = !audio.paused;
    $('jacket').classList.toggle('is-playing', on);
    $('play').setAttribute('aria-label', on ? '一時停止' : '再生');
    $('play').querySelector('path').setAttribute('d', on ? PAUSE : PLAY);
    clearInterval(timer);
    if (on) timer = setInterval(update, 100);
  }

  audio.addEventListener('play', showState);
  audio.addEventListener('pause', showState);
  audio.addEventListener('ended', () => { showState(); seekTo(0); });
  audio.addEventListener('loadedmetadata', () => { $('total').textContent = clock(audio.duration); });
  audio.addEventListener('error', () => say('曲を読み込めませんでした。'));

  $('play').addEventListener('click', () => (audio.paused ? play() : audio.pause()));
  $('seek').addEventListener('input', (e) => { if (audio.duration) seekTo((e.target.value / 1000) * audio.duration); });
  versions.forEach((b, i) => b.addEventListener('click', () => load(song.id, i)));
  tracks.forEach((b) => b.addEventListener('click', () => load(b.dataset.song, 0)));

  function fromHash() {
    const [id, name] = location.hash.slice(1).split('-');
    load(SONGS.some((s) => s.id === id) ? id : SONGS[0].id, name === 'metal' ? 1 : 0);
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();

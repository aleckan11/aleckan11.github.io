// Clips and photos are listed in media/media.json. Add more with tools/add_media.py.
{
const $ = s => document.querySelector(s);
const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Words under the name
const words = ['Trader', 'Developer', 'Data Scientist', 'Economist', 'Debater', 'Statistician', 'Golden Bear'];
const word = $('.word span');
if (!still && word.animate) {
  let i = 0;
  const wipe = (from, to) => word.animate([{ width: from + 'px' }, { width: to + 'px' }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' });
  const next = async () => {
    await wipe(word.offsetWidth, 2).finished;
    word.textContent = words[i = (i + 1) % words.length];
    const text = make('span', { textContent: word.textContent });
    text.style.cssText = 'position:absolute;visibility:hidden';
    word.parentNode.append(text);
    const width = text.offsetWidth;
    text.remove();
    await wipe(2, width).finished;
    setTimeout(next, 1900);
  };
  setTimeout(next, 2200);
}

// Rotating timelapses: a video plays once through, a still moves for 12 seconds.
const hero = $('.hero');
const setUpHero = list => {
  const seconds = 12;
  const slides = list.map((item, i) => {
    let el = i ? null : $('.slide');
    if (!el) {
      el = make('div', { className: 'slide ' + item.type });
      $('.reel').before(el);
    }
    const li = make('li');
    const button = make('button', { type: 'button', textContent: item.caption });
    button.onclick = () => show(i);
    li.append(button);
    $('.reel ul').append(li);
    return { ...item, el, button };
  });
  let now = 0, time = 0, last = 0, playing = !still;

  const load = s => {
    if (s.el.firstElementChild) return;
    const src = 'media/' + s.name;
    if (s.type === 'video') {
      const v = make('video', { muted: true, playsInline: true, preload: 'auto', poster: src + '.jpg', src: src + '.mp4' });
      s.el.append(v);
    } else s.el.append(make('img', { src: src + '.webp', alt: '' }));
  };
  const video = s => s.el.querySelector('video');
  const play = () => {
    const v = video(slides[now]);
    if (v) playing ? v.play().catch(() => {}) : v.pause();
  };
  const show = i => {
    const old = slides[now];
    slides.forEach(s => { s.el.classList.remove('on', 'out'); s.button.style.removeProperty('--p'); s.button.removeAttribute('aria-current'); });
    if (old !== slides[i]) old.el.classList.add('out');
    now = i;
    time = 0;
    const s = slides[i];
    load(s);
    s.el.classList.add('on');
    s.button.setAttribute('aria-current', 'true');
    const v = video(s);
    if (v) v.currentTime = 0;
    play();
    if (still) s.button.style.setProperty('--p', 1);
  };
  const tick = t => {
    const gap = Math.min(t - last, 100) / 1000;
    last = t;
    if (playing) {
      const s = slides[now], v = video(s);
      // If the browser refuses to play a video (low power mode), it counts as a still.
      const running = v && !v.paused;
      time = running ? v.currentTime : v && v.ended ? Infinity : time + gap;
      const length = running && v.duration ? v.duration : seconds;
      s.button.style.setProperty('--p', Math.min(1, time / length));
      if (length - time < 6) load(slides[(now + 1) % slides.length]);
      if (time >= length - (v ? 1.2 : 0)) show((now + 1) % slides.length);
    }
    requestAnimationFrame(tick);
  };
  const toggle = $('.reel > button');
  const label = () => {
    hero.classList.toggle('paused', !playing);
    toggle.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  };
  toggle.onclick = () => { playing = !playing; label(); play(); };
  toggle.hidden = still;
  label();
  slides[0].button.setAttribute('aria-current', 'true');
  if (still) { video(slides[0])?.pause(); slides[0].button.style.setProperty('--p', 1); }
  else requestAnimationFrame(t => { last = t; tick(t); });
};

// Photos
const setUpPhotos = list => {
  const box = $('dialog'), big = $('dialog img');
  let at = 0;
  const open = i => {
    at = (i + list.length) % list.length;
    big.src = `media/${list[at].name}-2000.webp`;
    big.alt = list[at].caption;
    $('dialog p').textContent = list[at].caption;
    if (!box.open) box.showModal();
  };
  list.forEach((p, i) => {
    const wide = p.w / p.h > 2.5;
    const b = make('button', { type: 'button', className: wide ? 'wide' : p.big ? 'big' : '' });
    const src = `media/${p.name}`;
    const small = Math.min(p.w, Math.max(800, Math.round(320 * p.w / p.h))), large = Math.min(p.w, Math.max(2000, Math.round(800 * p.w / p.h)));
    const img = make('img', { loading: 'lazy', alt: p.caption });
    img.sizes = wide ? '100vw' : p.big ? '(max-width:700px) 100vw, 66vw' : '(max-width:700px) 50vw, 33vw';
    img.srcset = `${src}-800.webp ${small}w, ${src}-2000.webp ${large}w`;
    b.append(img);
    b.onclick = () => open(i);
    $('.grid').append(b);
  });
  $('#prev').onclick = () => open(at - 1);
  $('#next').onclick = () => open(at + 1);
  $('#close').onclick = () => box.close();
  box.onkeydown = e => {
    if (e.key === 'ArrowLeft') open(at - 1);
    if (e.key === 'ArrowRight') open(at + 1);
  };
  let x = 0;
  big.addEventListener('touchstart', e => { x = e.touches.length === 1 ? e.touches[0].clientX : NaN; }, { passive: true });
  big.addEventListener('touchend', e => {
    const d = e.changedTouches[0].clientX - x;
    if (Math.abs(d) > 50) open(at + (d < 0 ? 1 : -1));
  });
};

fetch('media/media.json').then(r => r.json()).then(m => { setUpHero(m.hero); setUpPhotos(m.photos); });
}

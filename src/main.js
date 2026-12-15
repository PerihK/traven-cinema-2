import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import QRCode from 'qrcode';
import { seasons } from './data.js';
import { initHero } from './hero.js';
import { initCatalog } from './catalog.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');

/* ---------------- smooth scroll ---------------- */
const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();

function scrollToSection(section, immediate = false) {
  const offset = section.matches('#calc, #process') ? -20 : 0;
  lenis.scrollTo(section.id === 'top' ? 0 : section, { offset, duration: 1.6, immediate });
}

$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const section = document.getElementById(a.hash.slice(1));
  if (!section) return;
  e.preventDefault();
  closeMenu();
  scrollToSection(section);
}));

/* ---------------- toast ---------------- */
const toastEl = $('.toast');
let toastT;
const toast = (msg) => {
  toastEl.innerHTML = msg;
  toastEl.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 3200);
};

/* ---------------- placeholders (пока догенерируются картинки) ---------------- */
let placeholders = [], videos = [];
try { ({ placeholders = [], videos = [] } = await (await fetch('img/media.json', { cache: 'no-store' })).json()); } catch {}
const springPlaceholder = placeholders.includes('seasons/spring');

/* ---------------- hero ---------------- */
const hero = initHero({ seasons, springPlaceholder, videos });
if (videos.includes('nursery')) {
  const nh = $('.nursery__hero');
  nh.classList.add('has-video');
  const v = document.createElement('video');
  v.className = 'nursery__vid';
  v.muted = true; v.playsInline = true; v.preload = 'metadata';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.src = 'video/nursery.mp4';
  nh.insertBefore(v, nh.firstElementChild.nextSibling);
  // Плавный бесшовный цикл дрона: в конце пролёта видео мягко растворяется в исходный кадр (0.0s) и стартует заново
  let fading = false, inView = false;
  v.addEventListener('playing', () => { if (!fading) v.classList.add('is-on'); });
  v.addEventListener('timeupdate', () => {
    if (!fading && v.duration && v.currentTime >= v.duration - 0.9) {
      fading = true;
      v.classList.remove('is-on');
    }
  });
  v.addEventListener('ended', () => {
    v.currentTime = 0;
    fading = false;
    if (inView) v.play().catch(() => {});
  });
  gsap.fromTo(v, { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: nh, start: 'top bottom', end: 'bottom top', scrub: true } });
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) { if (v.readyState < 1) v.load(); v.play().catch(() => {}); }
    else v.pause();
  }).observe(nh);
} else if (!reduce) {
  // Живой утренний туман и золотые лучи рассвета над питомником (без тяжёлого MP4)
  const nh = $('.nursery__hero');
  const c = document.createElement('canvas');
  c.className = 'nursery__fx';
  c.setAttribute('aria-hidden', 'true');
  nh.insertBefore(c, nh.firstElementChild.nextSibling);
  const ctx = c.getContext('2d');
  let on = false, w = 0, h = 0;
  const sz = () => { const s = Math.min(devicePixelRatio || 1, 1.25); w = c.width = Math.round(nh.clientWidth * s); h = c.height = Math.round(nh.clientHeight * s); };
  sz(); window.addEventListener('resize', sz);
  const clouds = Array.from({ length: 7 }, (_, i) => ({ x: (i / 7) * 1.4 - 0.2, y: 0.42 + (i % 3) * 0.14, r: 0.28 + (i % 3) * 0.1, v: 0.004 + (i % 4) * 0.0018, a: 0.09 + (i % 2) * 0.05 }));
  const dust = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, vx: 0.00018 + Math.random() * 0.00025, vy: -0.00012 - Math.random() * 0.0002, ph: Math.random() * 6.28 }));
  let t0 = performance.now();
  const loop = () => {
    requestAnimationFrame(loop);
    if (!on || !w) return;
    const t = (performance.now() - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    // Мягкие лучи рассвета
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const cx = w * (0.40 + i * 0.12 + Math.sin(t * 0.18 + i * 2) * 0.04);
      ctx.save();
      ctx.translate(cx, h * 0.34);
      ctx.rotate(-0.34);
      const rx = w * 0.14, ry = h * 0.58;
      const g = ctx.createRadialGradient(0, -ry * 0.25, 0, 0, 0, ry);
      g.addColorStop(0, 'rgba(255, 218, 148, 0.11)');
      g.addColorStop(0.55, 'rgba(255, 200, 120, 0.04)');
      g.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.283); ctx.fill();
      ctx.restore();
    }
    // Плывущая дымка над рядами хвойных
    for (const cl of clouds) {
      const x = ((cl.x + t * cl.v) % 1.6 - 0.3) * w;
      const y = (cl.y + Math.sin(t * 0.25 + cl.x * 8) * 0.015) * h;
      const rad = cl.r * Math.max(w, h);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(245, 224, 186, ${cl.a})`);
      g.addColorStop(1, 'rgba(245, 224, 186, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, rad * 1.4, rad * 0.42, 0, 0, 6.283); ctx.fill();
    }
    // Золотые пылинки в контровом свете
    for (const d of dust) {
      d.x = (d.x + d.vx) % 1;
      d.y = (d.y + d.vy + 1) % 1;
      const a = 0.25 + 0.45 * Math.abs(Math.sin(t * 0.9 + d.ph));
      ctx.fillStyle = `rgba(255, 224, 160, ${a})`;
      ctx.beginPath(); ctx.arc(d.x * w, d.y * h, d.r, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  };
  loop();
  new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(nh);
}

/* ---------------- loader ---------------- */
const loader = $('.loader');
const count = $('.loader__count');
const intro = gsap.timeline();
intro
  .to('.loader__sprig .stem', { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' })
  .to('.loader__sprig .leaf', { strokeDashoffset: 0, fill: 'rgba(210,171,98,.25)', duration: 0.8, stagger: 0.12, ease: 'power2.out' }, '-=0.6')
  .to('.loader__word span', { y: 0, duration: 1, stagger: 0.06, ease: 'expo.out' }, 0.2);
const counter = { v: 0 };
const countTween = gsap.to(counter, { v: 100, duration: 2.0, ease: 'power2.inOut', onUpdate: () => (count.textContent = String(Math.round(counter.v)).padStart(2, '0')) });

await Promise.all([hero.ready(), document.fonts?.ready, new Promise((r) => countTween.eventCallback('onComplete', r))]);

gsap.timeline({ onComplete: () => { loader.remove(); } })
  .to('.loader__inner', { y: -40, opacity: 0, duration: 0.7, ease: 'power3.in' })
  .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '-=0.2')
  .add(() => {
    document.body.classList.remove('is-loading');
    lenis.start();
    // Галерея садов при инициализации добавляет высоту выше целевого раздела.
    const section = document.getElementById(location.hash.slice(1));
    if (section) {
      ScrollTrigger.refresh();
      lenis.resize();
      scrollToSection(section, true);
    }
    hero.start();
    $('.dock').classList.add('on');
  }, '-=0.6')
  .from('.hero__media', { scale: 1.18, duration: 2.2, ease: 'expo.out' }, '-=1.0')
  .from('.hero__title .line > span', { yPercent: 115, duration: 1.3, stagger: 0.1, ease: 'expo.out' }, '-=1.9')
  .from('.hero .reveal-up', { y: 24, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'power3.out' }, '-=1.5')
  .fromTo('.header', { yPercent: -100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=1.3');

/* ---------------- header ---------------- */
const header = $('.header');
let lastY = 0;
const onScroll = () => {
  const y = window.scrollY;
  if (Math.abs(y - lastY) < 4) return;
  const hide = y > lastY && y > 200 && !html.classList.contains('menu-open');
  header.classList.toggle('is-hidden', hide);
  html.classList.toggle('hdr-on', !hide && y > 200);
  header.classList.toggle('is-solid', y > innerHeight * 0.6);
  lastY = y;
};
window.addEventListener('scroll', onScroll, { passive: true });
ScrollTrigger.create({ trigger: '.kiriw', start: 'top 40px', end: 'bottom top', toggleClass: { targets: header, className: 'is-light' } });
const burger = $('.burger');
const closeMenu = () => { html.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); lenis.start(); };
burger.addEventListener('click', () => {
  const open = !html.classList.contains('menu-open');
  html.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  if (open) { lenis.stop(); gsap.from('.menu__nav a', { y: 60, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out', delay: 0.2 }); }
  else lenis.start();
});

/* ---------------- hero scroll-out ---------------- */
gsap.to('.hero__head, .seasons, .hero__scroll', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: true } });
gsap.to('.hero__media', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

/* ---------------- line reveals ---------------- */
$$('.h2, .cta__title').forEach((h) => {
  gsap.from($$('.line > span', h), { yPercent: 115, duration: 1.3, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
});
$$('.eyebrow').forEach((e) => {
  if (e.closest('.hero') || e.closest('.loader')) return;
  gsap.from(e, { opacity: 0, x: -20, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: e, start: 'top 90%' } });
});

/* ---------------- words light-up ---------------- */
$$('[data-words]').forEach((el) => {
  const words = el.innerHTML.split(/(\s+)/).map((w) => (w.trim() ? `<span class="w">${w}</span>` : w)).join('');
  el.innerHTML = words;
  const ws = $$('.w', el);
  ScrollTrigger.create({
    trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true,
    onUpdate: (st) => { const k = Math.round(st.progress * ws.length); ws.forEach((w, i) => w.classList.toggle('on', i < k)); },
  });
});
gsap.from('.manifest__sign', { opacity: 0, y: 30, duration: 1, scrollTrigger: { trigger: '.manifest__sign', start: 'top 90%' } });

/* ---------------- parallax images ---------------- */
[['.manifest__bg img', '.manifest'], ['.nursery__hero > img', '.nursery__hero'], ['.voice__bg img', '.voice']].forEach(([img, trig]) => {
  gsap.fromTo(img, { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: trig, start: 'top bottom', end: 'bottom top', scrub: true } });
});

/* ---------------- counters ---------------- */
$$('[data-count]').forEach((el) => {
  const end = +el.dataset.count, suf = el.dataset.suffix || '';
  const o = { v: 0 };
  gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => (el.textContent = fmt(o.v) + suf) });
});

/* ---------------- works: horizontal pin + before/after ---------------- */
const mm = gsap.matchMedia();
mm.add('(min-width: 960px)', () => {
  const track = $('.works__track');
  const dist = () => track.scrollWidth - innerWidth;
  const tw = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.works__pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
  $$('.case').forEach((c) => {
    const img = $('.ba', c);
    if (!img) return;
    gsap.fromTo(c, { opacity: 0.35 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left right', end: 'left 40%', scrub: true } });
  });
});
mm.add('(max-width: 959px)', () => {
  $$('.case').forEach((c) => gsap.from(c, { y: 60, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 85%' } }));
});

if ([1, 2, 3, 4].every((n) => placeholders.includes(`projects/p${n}-before`))) {
  $('.works__head .h2 .line:first-child > span').textContent = 'Избранные сады.';
  $('.works__head .h2 .line:last-child > span').innerHTML = '<em>Четыре</em> из 214.';
}
$$('[data-ba]').forEach((ba) => {
  const caseId = ba.closest('[data-case]')?.dataset.case;
  if (placeholders.includes(`projects/${caseId}-before`)) { ba.classList.add('ba--single'); ba.removeAttribute('data-ba'); return; }
  const set = (x) => ba.style.setProperty('--x', `${Math.max(0, Math.min(100, x))}%`);
  const pos = (e) => { const r = ba.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
  let drag = false, sx = 0, sy = 0, decided = false, horiz = false;
  ba.addEventListener('pointerdown', (e) => { drag = true; decided = e.pointerType !== 'touch'; horiz = decided; sx = e.clientX; sy = e.clientY; if (horiz) { ba.setPointerCapture(e.pointerId); ba.classList.add('is-drag'); set(pos(e)); } });
  ba.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!decided) { const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy); if (dx + dy > 6) { decided = true; horiz = dx > dy; if (horiz) { ba.setPointerCapture(e.pointerId); ba.classList.add('is-drag'); } } }
    if (horiz) set(pos(e));
  });
  const end = () => { drag = false; ba.classList.remove('is-drag'); };
  ba.addEventListener('pointerup', end);
  ba.addEventListener('pointercancel', end);
  // подсказка «потяни» при первом появлении
  const o = { x: 50 };
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    gsap.timeline({ delay: 0.3 })
      .fromTo(o, { x: 92 }, { x: 18, duration: 1.4, ease: 'power3.inOut', onUpdate: () => set(o.x) })
      .to(o, { x: 50, duration: 1.0, ease: 'power3.inOut', onUpdate: () => set(o.x) });
  }, { threshold: 0.6 });
  io.observe(ba);
});

/* ---------------- services ---------------- */
$$('.srv').forEach((s, i) => gsap.from(s, { opacity: 0, y: 40, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 92%' } }));
if (fine) {
  const fl = $('.srv__float'), flImg = $('img', fl);
  const xTo = gsap.quickTo(fl, 'x', { duration: 0.6, ease: 'power3' });
  const yTo = gsap.quickTo(fl, 'y', { duration: 0.6, ease: 'power3' });
  $$('.srv').forEach((s) => {
    s.addEventListener('mouseenter', () => { flImg.src = s.dataset.img; fl.classList.add('on'); });
    s.addEventListener('mouseleave', () => fl.classList.remove('on'));
  });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX + 30); yTo(e.clientY - 190); });
}

/* ---------------- catalog ---------------- */
const leadModal = $('.leadmodal');
const openLead = (text) => {
  toastEl.classList.remove('on');
  $('.msg', leadModal).textContent = text;
  leadModal.classList.add('on');
  leadModal.setAttribute('aria-hidden', 'false');
  lenis.stop();
};
const closeLead = () => { leadModal.classList.remove('on'); leadModal.setAttribute('aria-hidden', 'true'); lenis.start(); };
$('.leadmodal__close').addEventListener('click', closeLead);
leadModal.addEventListener('click', (e) => { if (e.target === leadModal) closeLead(); });
initCatalog({ toast, openLead, placeholders });
gsap.from('.shop .grid', { opacity: 0, y: 50, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.shop', start: 'top 85%' } });

/* ---------------- calculator ---------------- */
const form = $('.calc__form');
const range = $('input[type=range]', form);
const est = { from: 0, to: 0 };
const styleMul = { nature: 1, modern: 1.25, japan: 1.45, park: 0.8 };
const styleName = { nature: 'Природный', modern: 'Современный', japan: 'Японский', park: 'Пейзажный парк' };
const perSotka = { project: 22000, plants: 65000, big: 30000, lawn: 12000, water: 16000, light: 14000, stone: 26000, care: 0, pond: 5000 };
const workName = { project: 'Проект', plants: 'Озеленение', big: 'Крупномеры', lawn: 'Газон', water: 'Автополив', light: 'Освещение', stone: 'Мощение', pond: 'Водоём', care: 'Уход' };
let lastCalc = {};
const calc = () => {
  const a = +range.value;
  const style = form.style.value;
  const works = $$('input[name=w]:checked', form).map((i) => i.value);
  const k = Math.pow(a, 0.88);
  let total = 0;
  works.forEach((w) => { let v = perSotka[w] * k; if (w === 'plants') v *= styleMul[style]; if (w === 'pond') v += 600000; total += v; });
  if (!works.length) total = 0;
  const from = total * 0.85 / 1e6, to = total * 1.25 / 1e6;
  range.style.setProperty('--p', `${((a - 3) / 97) * 100}%`);
  $('.range__out b').textContent = a;
  gsap.to(est, { from, to, duration: 0.9, ease: 'power3.out', onUpdate: () => {
    $('.est-from').textContent = est.from.toFixed(1).replace('.', ',');
    $('.est-to').textContent = est.to.toFixed(1).replace('.', ',');
  } });
  $('.est-project').textContent = works.includes('project') ? `${2 + Math.ceil(a / 15)} недели` : '—';
  $('.est-build').textContent = a < 15 ? '1 сезон' : a < 50 ? '2 сезона' : '3 сезона';
  $('.est-plants').textContent = works.includes('plants') ? `~${fmt(a * 9 * styleMul[style] + (works.includes('big') ? a * 0.8 : 0))}` : '—';
  $('.estimate__bar i').style.width = `${Math.min(100, Math.max(6, (Math.log10(Math.max(total, 1e5)) - 5) / 2 * 100))}%`;
  lastCalc = { a, style, works, from, to };
};
form.addEventListener('input', calc);
calc();

$('.lead').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const now = new Date();
  const t = now.toTimeString().slice(0, 5);
  const t2 = new Date(now.getTime() + 15 * 60000).toTimeString().slice(0, 5);
  const src = new URLSearchParams(location.search).get('utm_source') || 'сайт · квиз';
  openLead(`🌿 Новая заявка · квиз\n\nИмя: ${f.name.value}\nКонтакт: ${f.phone.value}\nУчасток: ${lastCalc.a} соток\nСтиль: ${styleName[lastCalc.style]}\nРаботы: ${lastCalc.works.map((w) => workName[w]).join(', ') || '—'}\nОценка: ${lastCalc.from.toFixed(1).replace('.', ',')}–${lastCalc.to.toFixed(1).replace('.', ',')} млн ₽\nИсточник: ${src}\n\n⏱ ${t} · перезвонить до ${t2}\n→ карточка создана в amoCRM`);
});

/* ---------------- process ---------------- */
$$('.step').forEach((s) => {
  gsap.from(s, { opacity: 0, y: 40, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 88%' } });
  ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 40%', toggleClass: 'on' });
});

/* ---------------- kiriw ---------------- */
gsap.from('.kc', { opacity: 0, y: 30, duration: 0.9, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.kiriw__grid', start: 'top 85%' } });

/* ---------------- hood (под капотом) ---------------- */
const grid = document.createElement('div');
grid.className = 'hood-grid';
document.body.appendChild(grid);
const hoodBtns = $$('.hood-toggle');
let hoodSeen = false;
const toggleHood = (fromQr = false) => {
  const on = !html.classList.contains('hood-on');
  html.classList.toggle('hood-on', on);
  hoodBtns.forEach((b) => { b.setAttribute('aria-pressed', String(on)); b.style.animation = 'none'; });
  if (fromQr) closeQR();
  else if (on && !hoodSeen) { hoodSeen = true; toast('<b>Под капотом:</b> у каждого блока видно, какую задачу бизнеса он решает'); }
  ScrollTrigger.refresh();
};
hoodBtns.forEach((b) => b.addEventListener('click', () => toggleHood(!!b.closest('.qr'))));

/* ---------------- QR ---------------- */
const qr = $('.qr');
const siteUrl = location.origin + location.pathname.replace(/index\.html$/, '');
const qrTargets = { site: siteUrl + '?utm_source=qr-forum', tg: 'https://t.me/KiriwPerih' };
const drawQR = async (k) => {
  $('.qr__code', qr).innerHTML = await QRCode.toString(qrTargets[k], { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b100c', light: '#ece6d8' } });
  $('.qr__url', qr).textContent = qrTargets[k].replace(/^https?:\/\//, '').replace(/\?.*$/, '');
  $$('.qr__tabs button', qr).forEach((b) => b.classList.toggle('is-active', b.dataset.qr === k));
};
$$('.qr__tabs button', qr).forEach((b) => b.addEventListener('click', () => drawQR(b.dataset.qr)));
$$('.qr-open').forEach((b) => b.addEventListener('click', () => { toastEl.classList.remove('on'); drawQR('site'); qr.classList.add('on'); qr.setAttribute('aria-hidden', 'false'); lenis.stop(); }));
const closeQR = () => { qr.classList.remove('on'); qr.setAttribute('aria-hidden', 'true'); lenis.start(); };
$('.qr__close', qr).addEventListener('click', closeQR);
qr.addEventListener('click', (e) => { if (e.target === qr) closeQR(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeQR(); closeLead(); closeMenu(); } });

/* ---------------- cursor + magnetic ---------------- */
if (fine && !reduce) {
  html.classList.add('has-cursor');
  const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
  const dx = gsap.quickTo(dot, 'x', { duration: 0.04 }), dy = gsap.quickTo(dot, 'y', { duration: 0.04 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { html.classList.remove('has-cursor'); cur.classList.remove('is-on'); return; }
    html.classList.add('has-cursor');
    cur.classList.add('is-on');
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
  });
  document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
  document.addEventListener('pointerover', (e) => {
    const ba = e.target.closest('[data-ba]');
    const link = e.target.closest('a, button, label, input');
    const lightBg = e.target.closest('.kiriw, .qr__card, .btn--light');
    cur.classList.toggle('is-big', !!ba);
    label.textContent = ba ? 'Тяни' : '';
    cur.classList.toggle('is-link', !ba && !!link);
    cur.classList.toggle('is-dark', !ba && !!lightBg);
  });
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.25); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ---------------- refresh after images ---------------- */
window.addEventListener('load', () => ScrollTrigger.refresh());

/* ---------------- offline (для выставки) ---------------- */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { animate, spring } from 'motion';
import brandMark from '../../assets/soulmaps-icon.png';
import mascotMain from '../../assets/soulmaps-mascot.png';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

// Inject subtle top scroll progress bar
const progressBar = document.createElement('div');
progressBar.className = 'scroll-progress';
document.body.prepend(progressBar);

// 1. Lenis buttery-smooth inertia scroll synced with GSAP ScrollTrigger
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
const topbar = document.querySelector('.topbar');
lenis.on('scroll', ({ scroll }) => {
  ScrollTrigger.update();
  if (topbar) topbar.classList.toggle('scrolled', scroll > 24);
});
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const target = anchor.getAttribute('href');
    if (!target || target === '#') return;
    const el = document.querySelector(target);
    if (el) {
      e.preventDefault();
      lenis.scrollTo(el, { offset: -74 });
    }
  });
});

// 2. Real SoulMaps logo & mascot assets
document.querySelectorAll('[data-brand-mark]').forEach((img) => { img.src = brandMark; });
document.querySelectorAll('[data-mascot-main]').forEach((img) => { img.src = mascotMain; });

const favicon = document.createElement('link');
favicon.rel = 'icon';
favicon.href = brandMark;
document.head.append(favicon);

// 3. Scroll progress hairline
gsap.to(progressBar, {
  scaleX: 1,
  ease: 'none',
  scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.15 },
});

// 4. Hero entrance choreography
const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
heroTl
  .from('.js-hero', { y: 30, opacity: 0, duration: 0.85, stagger: 0.1 })
  .from('.js-phone-hero', { y: 48, opacity: 0, rotation: 13, scale: 0.94, duration: 1.05 }, '-=0.55')
  .from('.hero-pin-float', { scale: 0, opacity: 0, duration: 0.65, ease: 'back.out(1.8)' }, '-=0.5')
  .from('.js-mascot', { y: 34, opacity: 0, scale: 0.86, duration: 0.8, ease: 'back.out(1.5)' }, '-=0.45');

// Continuous gentle idle float on mascot & hero pin
gsap.to('.js-mascot', { y: -10, rotation: 3, duration: 2.3, repeat: -1, yoyo: true, ease: 'sine.inOut' });
gsap.to('.hero-pin-float', { y: -8, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.4 });

// 5. Layered ScrollTrigger parallax
gsap.to('.js-phone-hero', {
  y: -26,
  rotation: 4,
  ease: 'none',
  scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
});
gsap.to('.blob-mint', {
  y: 36,
  ease: 'none',
  scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
});

// 4-item feature strip stagger
gsap.from('.fs-item', {
  y: 22,
  opacity: 0,
  duration: 0.65,
  stagger: 0.08,
  ease: 'power3.out',
  scrollTrigger: { trigger: '.feature-strip', start: 'top 88%', once: true },
});

// Dark wave section layered depth parallax (phone vs mint backing card)
gsap.to('.js-phone-dark', {
  y: -24,
  rotation: -2,
  ease: 'none',
  scrollTrigger: { trigger: '.dark-wave-section', start: 'top bottom', end: 'bottom top', scrub: true },
});
gsap.to('.dark-phone-back', {
  y: 24,
  rotation: -14,
  ease: 'none',
  scrollTrigger: { trigger: '.dark-wave-section', start: 'top bottom', end: 'bottom top', scrub: true },
});

// Privacy glass card + staggered checklist reveal
gsap.from('.privacy-glass-card', {
  y: 34,
  scale: 0.96,
  opacity: 0,
  duration: 0.85,
  ease: 'power3.out',
  scrollTrigger: { trigger: '.privacy-glass-card', start: 'top 84%', once: true },
});
gsap.from('.privacy-list li', {
  x: 18,
  opacity: 0,
  duration: 0.55,
  stagger: 0.12,
  delay: 0.2,
  ease: 'power2.out',
  scrollTrigger: { trigger: '.privacy-glass-card', start: 'top 84%', once: true },
});

// CTA banner scale-in + pin pulse
gsap.from('.cta-banner', {
  y: 30,
  scale: 0.97,
  opacity: 0,
  duration: 0.85,
  ease: 'power3.out',
  scrollTrigger: { trigger: '.cta-banner', start: 'top 86%', once: true },
});
gsap.to('.cta-pin', {
  scale: 1.08,
  duration: 1.8,
  repeat: -1,
  yoyo: true,
  ease: 'sine.inOut',
});

// General section reveals
gsap.utils.toArray('.js-reveal').forEach((el) => {
  gsap.from(el, {
    y: 28,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%', once: true },
  });
});

// 6. Motion spring physics: magnetic buttons + tactile feature item lift
document.querySelectorAll('[data-magnetic]').forEach((btn) => {
  btn.addEventListener('pointermove', (e) => {
    const r = btn.getBoundingClientRect();
    animate(btn, { x: (e.clientX - r.left - r.width / 2) * 0.16, y: (e.clientY - r.top - r.height / 2) * 0.16 }, { type: spring, stiffness: 320, damping: 20 });
  });
  btn.addEventListener('pointerleave', () => {
    animate(btn, { x: 0, y: 0 }, { type: spring, stiffness: 260, damping: 18 });
  });
});

document.querySelectorAll('.fs-item').forEach((item) => {
  item.addEventListener('pointerenter', () => {
    animate(item, { y: -4, scale: 1.02 }, { type: spring, stiffness: 360, damping: 22 });
  });
  item.addEventListener('pointerleave', () => {
    animate(item, { y: 0, scale: 1 }, { type: spring, stiffness: 280, damping: 20 });
  });
});

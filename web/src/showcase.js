import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { animate, spring } from 'motion';
import brandMark from '../../assets/soulmaps-icon.png';
import mascotMain from '../../assets/soulmaps-mascot.png';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

// 1. Lenis smooth inertia scroll synced with GSAP ScrollTrigger
const lenis = new Lenis({
  duration: 1.1,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
lenis.on('scroll', ScrollTrigger.update);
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

// 2. Inject real SoulMaps logo & mascot assets
document.querySelectorAll('[data-brand-mark]').forEach((img) => { img.src = brandMark; });
document.querySelectorAll('[data-mascot-main]').forEach((img) => { img.src = mascotMain; });

const favicon = document.createElement('link');
favicon.rel = 'icon';
favicon.href = brandMark;
document.head.append(favicon);

// 3. GSAP + ScrollTrigger choreography
gsap.from('.js-hero', { y: 28, opacity: 0, duration: 0.85, stagger: 0.1, ease: 'power3.out' });
gsap.from('.js-hero-visual', { y: 36, opacity: 0, duration: 1, delay: 0.15, ease: 'power3.out' });

// Gentle floating mascot & parallax phones on scroll
gsap.to('.js-mascot', {
  y: -10,
  rotation: 3,
  duration: 2.2,
  repeat: -1,
  yoyo: true,
  ease: 'sine.inOut',
});

gsap.to('.js-phone-hero', {
  y: -22,
  rotation: 4,
  ease: 'none',
  scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
});

gsap.to('.js-phone-dark', {
  y: -18,
  rotation: -2,
  ease: 'none',
  scrollTrigger: { trigger: '.dark-wave-section', start: 'top bottom', end: 'bottom top', scrub: true },
});

gsap.utils.toArray('.js-reveal').forEach((el) => {
  gsap.from(el, {
    y: 30,
    opacity: 0,
    duration: 0.85,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 84%', once: true },
  });
});

// 4. Motion spring physics for magnetic buttons
document.querySelectorAll('[data-magnetic]').forEach((btn) => {
  btn.addEventListener('pointermove', (e) => {
    const r = btn.getBoundingClientRect();
    animate(btn, { x: (e.clientX - r.left - r.width / 2) * 0.14, y: (e.clientY - r.top - r.height / 2) * 0.14 }, { type: spring, stiffness: 320, damping: 20 });
  });
  btn.addEventListener('pointerleave', () => {
    animate(btn, { x: 0, y: 0 }, { type: spring, stiffness: 260, damping: 18 });
  });
});

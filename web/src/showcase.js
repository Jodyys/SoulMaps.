import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import brandMark from '../../assets/soulmaps-icon.png';
import mascotMain from '../../assets/soulmaps-mascot.png';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
  const lenis = new Lenis({
    duration: 1.05,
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
        lenis.scrollTo(el, { offset: -68 });
      }
    });
  });

  gsap.to('.js-device-stage', {
    y: -28,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
    },
  });
}

// Real SoulMaps logo & mascot assets
document.querySelectorAll('[data-brand-mark]').forEach((img) => { img.src = brandMark; });
document.querySelectorAll('[data-mascot-main]').forEach((img) => { img.src = mascotMain; });

const favicon = document.createElement('link');
favicon.rel = 'icon';
favicon.href = brandMark;
document.head.append(favicon);

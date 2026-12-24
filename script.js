import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = window.matchMedia('(max-width: 700px)');

  const progressBar = $('#pageProgress');
  const storyStage = $('.story-stage');
  const storyScenes = $$('.story-scene');
  const storyCurrent = $('#storyCurrent');
  const storyProgress = $('#storyProgress');
  const header = $('.site-header');
  const heroVideo = $('.hero-video');
  heroVideo?.addEventListener('error', () => $('.hero-media')?.classList.add('video-failed'));
  heroVideo?.addEventListener('stalled', () => $('.hero-media')?.classList.add('video-failed'));
  if (reduceMotion.matches && heroVideo) heroVideo.pause();
  let scheduled = false;
  let lenis = null;
  let activeScene = 0;

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const ease = (n) => 1 - Math.pow(1 - n, 3);

  function updateStory() {
    if (!storyStage || !storyScenes.length || reduceMotion.matches || smallScreen.matches) return;
    const rect = storyStage.getBoundingClientRect();
    const total = Math.max(1, storyStage.offsetHeight - window.innerHeight);
    const travelled = clamp(-rect.top, 0, total);
    const progress = clamp(travelled / total, 0, 1);
    const timeline = progress * storyScenes.length;
    const currentIndex = Math.min(storyScenes.length - 1, Math.floor(timeline));

    storyScenes.forEach((scene, index) => {
      const local = timeline - index;
      let opacity = 0;
      let reveal = 0;
      let exit = 0;
      if (local < 0.18 && local > -0.12) {
        reveal = ease(clamp((local + 0.12) / 0.30, 0, 1));
        opacity = reveal;
      } else if (local >= 0.18 && local <= 0.80) {
        reveal = 1;
        opacity = 1;
      } else if (local > 0.80 && local <= 1.02) {
        if (index === storyScenes.length - 1) {
          // Hold the final frame until the sticky sequence releases into the work section.
          opacity = 1;
          reveal = 1;
        } else {
          exit = clamp((local - 0.80) / 0.22, 0, 1);
          opacity = 1 - ease(exit);
          reveal = 1;
        }
      }

      scene.style.opacity = String(opacity);
      scene.style.visibility = opacity > 0.01 ? 'visible' : 'hidden';
      // Keep every scene full-bleed. A horizontal translate combined with an image
      // clip-path caused a visible grey panel at the right edge during transitions.
      scene.style.transform = 'translate3d(0, 0, 0)';
      scene.classList.toggle('is-active', index === currentIndex);

      const image = $('.scene-image', scene);
      if (image) {
        const scale = local < .8 ? 1.065 - .045 * clamp((local + .1) / .9, 0, 1) : 1.02 + exit * .035;
        image.style.transform = `scale(${scale})`;
        // Reveal with the scene opacity, not a clipped image edge.
        image.style.clipPath = 'none';
      }

      const copy = $('.scene-copy', scene);
      if (copy) {
        const copyProgress = ease(clamp((local + .02) / .33, 0, 1));
        const copyOpacity = local > .82 ? 1 - ease(clamp((local - .82) / .18, 0, 1)) : copyProgress;
        copy.style.opacity = String(copyOpacity);
        copy.style.transform = `translate3d(0, calc(-43% + ${(1 - copyProgress) * 1.6}rem), 0)`;
      }
    });

    const sceneNumber = String(currentIndex + 2).padStart(2, '0');
    if (storyCurrent) storyCurrent.textContent = sceneNumber;
    if (storyProgress) storyProgress.style.width = `${progress * 100}%`;
    activeScene = currentIndex;
  }

  function updateGlobalProgress() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const amount = clamp(window.scrollY / maxScroll, 0, 1);
    if (progressBar) progressBar.style.width = `${amount * 100}%`;
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 28);
    updateStory();
    scheduled = false;
  }

  function requestTick() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(updateGlobalProgress);
  }
  window.addEventListener('resize', requestTick, { passive: true });
  window.addEventListener('load', requestTick, { once: true });

  // One animation clock: GSAP ticker drives Lenis, which updates ScrollTrigger.
  // Keep native scrolling for touch-first and reduced-motion users.
  if (!reduceMotion.matches && !smallScreen.matches) {
    lenis = new Lenis({
      autoRaf: false,
      duration: 0.82,
      smoothWheel: true,
      syncTouch: false,
      anchors: true,
    });
    lenis.on('scroll', () => {
      ScrollTrigger.update();
      requestTick();
    });
    const tickLenis = (time) => lenis?.raf(time * 1000);
    gsap.ticker.add(tickLenis);
    gsap.ticker.lagSmoothing(500, 33);
    window.addEventListener('pagehide', () => {
      gsap.ticker.remove(tickLenis);
      lenis?.destroy();
      lenis = null;
    }, { once: true });
  } else {
    window.addEventListener('scroll', requestTick, { passive: true });
  }

  // Keep scenes readable in reduced-motion and mobile layouts: CSS turns the sequence into normal document flow.
  function resetScenesForFlow() {
    if (!reduceMotion.matches && !smallScreen.matches) {
      requestTick();
      return;
    }
    storyScenes.forEach((scene) => {
      scene.style.opacity = '1';
      scene.style.visibility = 'visible';
      scene.style.transform = 'none';
      const image = $('.scene-image', scene);
      const copy = $('.scene-copy', scene);
      if (image) { image.style.transform = 'none'; image.style.clipPath = 'none'; }
      if (copy) { copy.style.opacity = '1'; copy.style.transform = 'none'; }
    });
    if (storyProgress) storyProgress.style.width = '100%';
  }
  reduceMotion.addEventListener?.('change', resetScenesForFlow);
  smallScreen.addEventListener?.('change', resetScenesForFlow);

  const menuToggle = $('#menuToggle');
  const mobileNav = $('#mobileNav');
  function closeMenu() {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    mobileNav.hidden = true;
    document.body.classList.remove('menu-open');
  }
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const opening = menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(opening));
      menuToggle.setAttribute('aria-label', opening ? 'Close navigation' : 'Open navigation');
      mobileNav.hidden = !opening;
      document.body.classList.toggle('menu-open', opening);
      if (opening) $('a', mobileNav)?.focus({ preventScroll: true });
    });
    $$('a', mobileNav).forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', () => { if (!smallScreen.matches) closeMenu(); }, { passive: true });
  }

  const revealItems = $$('[data-reveal], .reveal-item');
  if ('IntersectionObserver' in window && !reduceMotion.matches && !smallScreen.matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // Keep navigation's current item in sync with the major destinations.
  const navLinks = $$('.desktop-nav .nav-link');
  const navTargets = navLinks.map((link) => $(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && navTargets.length) {
    const navObserver = new IntersectionObserver((entries) => {
      const candidates = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (!candidates.length) return;
      navLinks.forEach((link) => link.classList.toggle('is-current', link.getAttribute('href') === `#${candidates[0].target.id}`));
    }, { rootMargin: '-25% 0px -60% 0px', threshold: [0, .15, .4, .7] });
    navTargets.forEach((target) => navObserver.observe(target));
  }


  // Keep anchor navigation reliable with a fixed translucent header and pinned storytelling.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href');
    if (!id || id === '#') return;
    const target = $(id);
    if (!target) return;
    event.preventDefault();
    closeMenu();
    const headerHeight = header?.getBoundingClientRect().height || 0;
    const targetTop = id === '#home' ? 0 : Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerHeight - 8);
    history.replaceState(null, '', id);
    if (lenis && !reduceMotion.matches && !smallScreen.matches) {
      lenis.scrollTo(targetTop, { duration: 0.55, force: true, lock: false });
    } else {
      window.scrollTo({ top: targetTop, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
  });

  // Interactive automotive gallery.
  const slides = $$('.work-slide');
  const dots = $$('#workDots button');
  let workIndex = 0;
  function showWorkSlide(index) {
    if (!slides.length) return;
    workIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === workIndex);
      slide.setAttribute('aria-hidden', String(i !== workIndex));
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === workIndex);
      dot.setAttribute('aria-pressed', String(i === workIndex));
    });
    const active = slides[workIndex];
    const category = $('#workCategory');
    const count = $('#workCount');
    const title = $('#workTitle');
    const description = $('#workDescription');
    const result = $('#workResult');
    if (category) category.textContent = active.dataset.category || 'Featured project';
    if (count) count.innerHTML = `${String(workIndex + 1).padStart(2, '0')} <span>/</span> ${String(slides.length).padStart(2, '0')}`;
    if (title) title.textContent = active.dataset.title || 'Featured project';
    if (description) description.textContent = active.dataset.description || '';
    if (result) result.textContent = active.dataset.result || '';
    // Load the selected slide eagerly when it becomes active so it never fades in blank.
    const img = active.querySelector('img');
    if (img) img.loading = 'eager';
  }
  $('#workPrev')?.addEventListener('click', () => showWorkSlide(workIndex - 1));
  $('#workNext')?.addEventListener('click', () => showWorkSlide(workIndex + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => showWorkSlide(i)));
  showWorkSlide(0);

  // Service cards open a short, accessible detail dialog.
  const serviceDetails = {
    detailing: { title: 'Precision detailing', text: 'A methodical exterior and interior reset: careful wash techniques, decontamination, finish refinement and a considered final detail. The right package depends on the vehicle and the finish you want to achieve.' },
    protection: { title: 'Paint protection', text: 'Ceramic coatings enhance gloss and make routine maintenance easier. Paint protection film adds a physical barrier in vulnerable areas. We can help you choose an approach around your driving habits and priorities.' },
    customisation: { title: 'Considered customisation', text: 'Refine the look of your car with tasteful visual details and finish choices that work with its original design. Every recommendation should suit the vehicle, your taste and how you use it.' },
    interior: { title: 'Interior care', text: 'Bring the cabin back into focus with material-appropriate cleaning and careful attention to leather, trim, glass and touchpoints. The aim is a fresh, well-kept interior without harsh treatment.' }
  };
  const serviceDialog = $('#serviceDialog');
  const serviceDialogTitle = $('#serviceDialogTitle');
  const serviceDialogText = $('#serviceDialogText');
  $$('.service-item[data-service]').forEach((button) => button.addEventListener('click', () => {
    const detail = serviceDetails[button.dataset.service];
    if (!detail || !serviceDialog) return;
    serviceDialogTitle.textContent = detail.title;
    serviceDialogText.textContent = detail.text;
    if (typeof serviceDialog.showModal === 'function') serviceDialog.showModal();
    else serviceDialog.setAttribute('open', '');
  }));
  $('#serviceDialogClose')?.addEventListener('click', () => serviceDialog?.close());
  $('#serviceDialogCta')?.addEventListener('click', () => serviceDialog?.close());
  serviceDialog?.addEventListener('click', (event) => { if (event.target === serviceDialog) serviceDialog.close(); });

  const form = $('#quoteForm');
  const feedback = $('#formFeedback');
  if (form && feedback) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      feedback.className = 'form-feedback';
      const fields = $$('input[required], select[required]', form);
      let firstInvalid = null;
      fields.forEach((field) => {
        const valid = field.checkValidity();
        field.setAttribute('aria-invalid', String(!valid));
        if (!valid && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) {
        feedback.textContent = 'Please check the required fields and enter a valid email address.';
        feedback.classList.add('is-error');
        firstInvalid.focus();
        return;
      }
      feedback.textContent = 'Your details passed local validation. This demo does not send or store submissions; connect a form endpoint to receive enquiries.';
      feedback.classList.add('is-success');
      form.reset();
      fields.forEach((field) => field.removeAttribute('aria-invalid'));
    });
    $$('input, select', form).forEach((field) => field.addEventListener('input', () => field.removeAttribute('aria-invalid')));
  }

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
  resetScenesForFlow();
  requestTick();
})();

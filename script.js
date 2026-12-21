const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const FADE_MS = 280;
let closeMobileMenu = () => {};

/* One delegated handler covers desktop and dynamically created mobile links. */
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href$=".html"]:not([target="_blank"])');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

  event.preventDefault();
  closeMobileMenu();
  document.body.classList.add('page-leaving');
  window.setTimeout(() => {
    window.location.href = link.href;
  }, FADE_MS);
});

/* ---------- Mobile hamburger menu ---------- */
const header = document.querySelector('.site-header');
const desktopNav = document.querySelector('.site-header > .nav');

if (header && desktopNav) {
  const toggle = document.createElement('button');
  toggle.className = 'mobile-menu-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-label', 'Open menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<span></span><span></span><span></span>';
  header.appendChild(toggle);

  const mobileMenu = document.createElement('div');
  mobileMenu.className = 'mobile-menu';
  mobileMenu.setAttribute('aria-hidden', 'true');

  const close = document.createElement('button');
  close.className = 'mobile-menu-close';
  close.type = 'button';
  close.setAttribute('aria-label', 'Close menu');
  close.textContent = '×';

  const linksWrap = document.createElement('nav');
  linksWrap.className = 'mobile-menu-links';
  linksWrap.setAttribute('aria-label', 'Mobile navigation');

  [...desktopNav.querySelectorAll('a:not(.social)')].forEach((link) => {
    const clone = link.cloneNode(true);
    linksWrap.appendChild(clone);
  });

  const socialWrap = document.createElement('div');
  socialWrap.className = 'mobile-menu-social';

  const linkedin = desktopNav.querySelector('.linkedin');
  const instagram = desktopNav.querySelector('.instagram');

  if (linkedin) socialWrap.appendChild(linkedin.cloneNode(true));
  if (instagram) socialWrap.appendChild(instagram.cloneNode(true));

  mobileMenu.appendChild(close);
  mobileMenu.appendChild(linksWrap);
  mobileMenu.appendChild(socialWrap);
  document.body.appendChild(mobileMenu);

  function setMenuOpen(open) {
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('mobile-menu-open', open);
  }

  closeMobileMenu = () => setMenuOpen(false);

  toggle.addEventListener('click', () => setMenuOpen(true));
  close.addEventListener('click', closeMobileMenu);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
      closeMobileMenu();
    }
  });
}

/* ---------- Artwork viewer with fade ---------- */
const projects = [...document.querySelectorAll('.project')];
const viewer = document.getElementById('viewer');

if (projects.length && viewer) {
  const viewerImage = document.getElementById('viewerImage');
  const viewerCaption = document.getElementById('viewerCaption');
  const closeButton = document.getElementById('viewerClose');
  const prevButton = document.getElementById('viewerPrev');
  const nextButton = document.getElementById('viewerNext');
  let currentIndex = 0;
  let swapTimer;

  function setViewerImage(index, initial = false) {
    currentIndex = (index + projects.length) % projects.length;
    const project = projects[currentIndex];
    const nextSrc = project.dataset.full;
    const nextAlt = project.querySelector('img').alt;
    const nextTitle = project.dataset.title || '';

    clearTimeout(swapTimer);

    if (!initial) {
      viewerImage.classList.add('is-changing');
    }

    swapTimer = window.setTimeout(() => {
      viewerImage.src = nextSrc;
      viewerImage.alt = nextAlt;
      viewerCaption.textContent = nextTitle;

      if (viewerImage.complete) {
        requestAnimationFrame(() => viewerImage.classList.remove('is-changing'));
      } else {
        viewerImage.addEventListener('load', () => {
          viewerImage.classList.remove('is-changing');
        }, { once: true });
      }
    }, initial ? 0 : 170);
  }

  function showProject(index) {
    setViewerImage(index, true);
    viewer.classList.add('is-open');
    viewer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('viewer-open');
  }

  function closeViewer() {
    viewer.classList.remove('is-open');
    viewer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('viewer-open');

    window.setTimeout(() => {
      if (!viewer.classList.contains('is-open')) {
        viewerImage.src = '';
      }
    }, FADE_MS);
  }

  projects.forEach((project, index) => {
    project.addEventListener('click', () => {
      // Book-slider lightbox is mobile-only; illustration gallery items
      // continue to open the viewer at every viewport size.
      if (project.classList.contains('book-zoom') && !window.matchMedia('(max-width: 760px)').matches) {
        return;
      }
      showProject(index);
    });
  });

  closeButton.addEventListener('click', closeViewer);
  prevButton.addEventListener('click', () => setViewerImage(currentIndex - 1));
  nextButton.addEventListener('click', () => setViewerImage(currentIndex + 1));

  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) closeViewer();
  });

  document.addEventListener('keydown', (event) => {
    if (!viewer.classList.contains('is-open')) return;
    if (event.key === 'Escape') closeViewer();
    if (event.key === 'ArrowLeft') setViewerImage(currentIndex - 1);
    if (event.key === 'ArrowRight') setViewerImage(currentIndex + 1);
  });
}

/* ---------- Design page image sliders ---------- */
const designSliders = [...document.querySelectorAll('[data-slider]')];

designSliders.forEach((designSlider) => {
  const slides = [...designSlider.querySelectorAll('[data-slide]')];
  const dotsWrap = designSlider.querySelector('.design-slider-dots');
  const prev = designSlider.querySelector('.design-slider-prev');
  const next = designSlider.querySelector('.design-slider-next');
  const viewport = designSlider.querySelector('.design-slider-viewport');
  const track = designSlider.querySelector('.design-slide-track');
  const slideMode = designSlider.dataset.sliderMode === 'slide' && track;
  let currentSlide = 0;
  let touchStartX = null;

  if (!slides.length) return;

  // Dot count follows slide count, with optional custom accessible labels.
  const labels = dotsWrap?.dataset.dotLabels?.split('|') || [];
  const prefix = dotsWrap?.dataset.dotPrefix || 'Show slide';
  const dots = dotsWrap ? slides.map((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'design-slider-dot';
    dot.type = 'button';
    dot.setAttribute('aria-label', labels[i] || `${prefix} ${i + 1}`);
    dotsWrap.appendChild(dot);
    return dot;
  }) : [];

  function showSlide(index) {
    currentSlide = (index + slides.length) % slides.length;

    if (slideMode) {
      track.style.transform = `translateX(-${currentSlide * 100}%)`;
    }

    slides.forEach((slide, i) => {
      const active = i === currentSlide;
      if (!slideMode) slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });

    dots.forEach((dot, i) => {
      const active = i === currentSlide;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-current', String(active));
    });
  }

  prev?.addEventListener('click', () => showSlide(currentSlide - 1));
  next?.addEventListener('click', () => showSlide(currentSlide + 1));

  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => showSlide(index));
  });

  designSlider.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') showSlide(currentSlide - 1);
    if (event.key === 'ArrowRight') showSlide(currentSlide + 1);
  });

  viewport?.addEventListener('touchstart', (event) => {
    touchStartX = event.changedTouches[0].clientX;
  }, { passive: true });

  viewport?.addEventListener('touchend', (event) => {
    if (touchStartX === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX;
    touchStartX = null;

    if (Math.abs(distance) < 45) return;
    showSlide(currentSlide + (distance < 0 ? 1 : -1));
  }, { passive: true });

  showSlide(0);
});

/* ---------- Sticky header behavior ---------- */
if (header) {
  const updateStickyHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };

  updateStickyHeader();
  window.addEventListener('scroll', updateStickyHeader, { passive: true });
}


/* ---------- Books panoramic horizontal viewer ---------- */
document.querySelectorAll('[data-panorama]').forEach((panorama) => {
  const viewport = panorama.querySelector('[data-panorama-viewport]');
  const prev = panorama.querySelector('.book-panorama-prev');
  const next = panorama.querySelector('.book-panorama-next');

  if (!viewport) return;

  function pan(direction) {
    viewport.scrollBy({
      left: direction * Math.max(240, viewport.clientWidth * 0.72),
      behavior: 'smooth'
    });
  }

  prev?.addEventListener('click', () => pan(-1));
  next?.addEventListener('click', () => pan(1));

  panorama.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    pan(event.key === 'ArrowLeft' ? -1 : 1);
  });
});

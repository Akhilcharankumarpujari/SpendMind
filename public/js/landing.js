const header = document.getElementById('site-header');
const menuToggle = document.getElementById('menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');

// 1. Sticky header frosted border on scroll
function syncHeaderScroll() {
  if (!header) return;
  header.classList.toggle('scrolled', window.scrollY > 8);
}
window.addEventListener('scroll', syncHeaderScroll, { passive: true });
syncHeaderScroll();

// 2. Mobile navigation drawer
function setMenuOpen(open) {
  if (!menuToggle || !mobileMenu) return;
  menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  mobileMenu.hidden = !open;
}

if (menuToggle && mobileMenu) {
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isOpen);
  });

  mobileMenu.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (
      menuToggle.getAttribute('aria-expanded') === 'true' &&
      !header.contains(e.target)
    ) {
      setMenuOpen(false);
    }
  });
}

// 3. Interactive App Preview Tabs (with arrow-key navigation)
const tabs = Array.from(document.querySelectorAll('.preview-tab[role="tab"]'));
const panels = Array.from(document.querySelectorAll('.preview-panel[role="tabpanel"]'));

function activatePreviewTab(targetTab, { focus = false } = {}) {
  const targetKey = targetTab.dataset.preview;
  for (const tab of tabs) {
    const isSelected = tab === targetTab;
    tab.classList.toggle('active', isSelected);
    tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    tab.setAttribute('tabindex', isSelected ? '0' : '-1');
  }

  for (const panel of panels) {
    const match = panel.id === `panel-${targetKey}`;
    panel.hidden = !match;
  }

  if (focus) {
    targetTab.focus();
  }
}

for (const tab of tabs) {
  tab.addEventListener('click', () => activatePreviewTab(tab));

  tab.addEventListener('keydown', (e) => {
    const idx = tabs.indexOf(tab);
    if (idx === -1) return;

    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      activatePreviewTab(tabs[nextIdx], { focus: true });
    }
  });
}

// 4. Progressive scroll reveal (elements stay visible if IO/motion disabled)
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealTargets = Array.from(document.querySelectorAll('.reveal-target'));

if (!prefersReducedMotion && 'IntersectionObserver' in window && revealTargets.length > 0) {
  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
  );

  for (const el of revealTargets) {
    const rect = el.getBoundingClientRect();
    // Only hide elements that start below the initial viewport fold
    if (rect.top > window.innerHeight * 0.92) {
      el.classList.add('reveal-ready');
      observer.observe(el);
    }
  }
}

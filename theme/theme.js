(() => {
  'use strict';

  const doc = document;
  doc.documentElement.classList.add('seno-js');

  // A tiny fallback for static exports where the theme's lazy loader is absent.
  // Never replaces an already usable image source.
  const promoteLazyImages = () => {
    doc.querySelectorAll('img[data-src], img[data-lazyloaded]').forEach((img) => {
      const src = img.getAttribute('data-src');
      const current = img.getAttribute('src') || '';
      if (src && (!current || current.startsWith('data:') || !img.complete || img.naturalWidth === 0)) {
        img.setAttribute('src', src);
      }
      const srcset = img.getAttribute('data-srcset');
      if (srcset) img.setAttribute('srcset', srcset);
      const sizes = img.getAttribute('data-sizes');
      if (sizes) img.setAttribute('sizes', sizes);
      img.removeAttribute('data-lazyloaded');
    });
  };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', promoteLazyImages, { once: true });
  } else {
    promoteLazyImages();
  }

  // Visual-only header state used by the stylesheet.
  const updateHeader = () => {
    const header = doc.querySelector('.site-header');
    if (header) header.classList.toggle('seno-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  // Kadence drawer fallback: some static exports lose the theme's drawer
  // controller, so wire the existing triggers without changing any links.
  const drawerFor = (trigger) => {
    const selector = trigger.getAttribute('data-toggle-target');
    return selector ? doc.querySelector(selector) : null;
  };

  const setDrawer = (trigger, open) => {
    const drawer = drawerFor(trigger);
    if (!drawer) return;
    const bodyClass = trigger.getAttribute('data-toggle-body-class');
    drawer.classList.toggle('show-drawer', open);
    if (open) {
      requestAnimationFrame(() => drawer.classList.add('active'));
      if (bodyClass) doc.body.classList.add(bodyClass);
    } else {
      drawer.classList.remove('active');
      if (bodyClass) doc.body.classList.remove(bodyClass);
    }
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    const focusSelector = trigger.getAttribute(open ? 'data-set-focus' : 'data-set-focus');
    if (open && focusSelector) {
      const target = doc.querySelector(focusSelector);
      if (target) target.focus({ preventScroll: true });
    }
  };

  doc.addEventListener('click', (event) => {
    const trigger = event.target.closest('.popup-drawer .drawer-toggle, .mobile-toggle-open-container .menu-toggle-open');
    if (trigger) {
      event.preventDefault();
      const drawer = drawerFor(trigger);
      if (drawer) {
        const opening = !drawer.classList.contains('active');
        setDrawer(trigger, opening);
        return;
      }
    }
    const overlay = event.target.closest('.popup-drawer .drawer-overlay');
    if (overlay) {
      const drawer = overlay.closest('.popup-drawer');
      const close = drawer?.querySelector('.menu-toggle-close');
      if (close) setDrawer(close, false);
    }
  });

  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    doc.querySelectorAll('.popup-drawer.active .menu-toggle-close').forEach((close) => setDrawer(close, false));
  });

  doc.querySelectorAll('.mobile-drawer-content a').forEach((link) => {
    link.addEventListener('click', () => {
      const close = doc.querySelector('.popup-drawer.active .menu-toggle-close');
      if (close) setDrawer(close, false);
    });
  });

  // Kadence accordion fallback for the static export.
  doc.querySelectorAll('.kt-accordion-pane').forEach((pane) => {
    const header = pane.querySelector('.kt-blocks-accordion-header');
    const panel = pane.querySelector('.kt-accordion-panel');
    if (!header || !panel) return;
    const sync = (open) => {
      pane.classList.toggle('kt-accordion-pane-active', open);
      header.classList.toggle('kt-accordion-panel-active', open);
      panel.classList.toggle('kt-accordion-panel-hidden', !open);
      header.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    };
    sync(!panel.classList.contains('kt-accordion-panel-hidden'));
    header.addEventListener('click', () => {
      sync(panel.classList.contains('kt-accordion-panel-hidden'));
    });
  });

  // Preserve keyboard focus visibility for the drawer trigger.
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const open = doc.querySelector('.menu-toggle-open[aria-expanded="true"]');
      if (open) open.focus();
    }
  });
})();

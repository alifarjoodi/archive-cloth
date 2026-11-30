/* نوار ناوبری پایین صفحه در نسخهٔ موبایل (mobile navbar)
   در دسکتاپ پنهان است و در موبایل (<= 739px) دسترسی سریع به خانه، جستجو، علاقه‌مندی و سبد خرید می‌دهد. */
(() => {
  'use strict';

  const isArchive = Boolean(document.getElementById('products'));
  const icons = {
    home: '<path d="m3 10 9-7 9 7"/><path d="M5 9v10a2 2 0 0 0 2 2h3v-6h4v6h3a2 2 0 0 0 2-2V9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>',
    heart: '<path d="M20.8 4.9a5.4 5.4 0 0 0-7.6 0L12 6.1l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.5a5.4 5.4 0 0 0 0-7.6Z"/>',
    bag: '<path d="M5 8h14l1 11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;

  const homeItem = isArchive
    ? `<button class="mobile-nav-item is-active" type="button" data-nav="home" aria-current="page">
        <span class="mobile-nav-icon">${icon('home')}</span>
        <span class="mobile-nav-label">خانه</span>
      </button>`
    : `<a class="mobile-nav-item" href="index.html" data-nav="home">
        <span class="mobile-nav-icon">${icon('home')}</span>
        <span class="mobile-nav-label">خانه</span>
      </a>`;

  const searchItem = isArchive
    ? `<button class="mobile-nav-item" type="button" data-nav="search">
        <span class="mobile-nav-icon">${icon('search')}</span>
        <span class="mobile-nav-label">جستجو</span>
      </button>`
    : `<a class="mobile-nav-item" href="index.html?search=1" data-nav="search">
        <span class="mobile-nav-icon">${icon('search')}</span>
        <span class="mobile-nav-label">جستجو</span>
      </a>`;

  const favoritesItem = isArchive
    ? `<button class="mobile-nav-item" type="button" data-nav="favorites" aria-pressed="false">
        <span class="mobile-nav-icon">${icon('heart')}</span>
        <span class="mobile-nav-label">علاقه‌مندی</span>
      </button>`
    : `<a class="mobile-nav-item" href="index.html?favorites=1" data-nav="favorites">
        <span class="mobile-nav-icon">${icon('heart')}</span>
        <span class="mobile-nav-label">علاقه‌مندی</span>
      </a>`;

  const cartItem = `<button class="mobile-nav-item mobile-nav-cart" type="button" data-nav="cart" data-cart-open aria-controls="cart" aria-expanded="false" aria-haspopup="dialog">
      <span class="mobile-nav-icon">${icon('bag')}<span class="cart-count" data-cart-count hidden></span></span>
      <span class="mobile-nav-label">سبد خرید</span>
    </button>`;

  document.body.insertAdjacentHTML('beforeend', `
    <nav class="mobile-navbar" aria-label="ناوبری پایین موبایل">
      ${homeItem}
      ${searchItem}
      ${favoritesItem}
      ${cartItem}
    </nav>`);

  const nav = document.querySelector('.mobile-navbar');
  const homeBtn = nav.querySelector('[data-nav="home"]');
  const favoritesBtn = nav.querySelector('[data-nav="favorites"]');

  if (isArchive) {
    nav.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-nav]');
      if (!btn || btn.dataset.nav === 'cart') return;
      window.dispatchEvent(new CustomEvent('sakaw:nav-action', { detail: { action: btn.dataset.nav } }));
    });

    const syncState = (favoriteMode) => {
      const homeActive = !favoriteMode;
      homeBtn.classList.toggle('is-active', homeActive);
      if (homeActive) homeBtn.setAttribute('aria-current', 'page');
      else homeBtn.removeAttribute('aria-current');

      favoritesBtn.classList.toggle('is-active', Boolean(favoriteMode));
      favoritesBtn.setAttribute('aria-pressed', String(Boolean(favoriteMode)));
    };

    window.addEventListener('sakaw:ui-sync', (event) => {
      const { favoriteMode = false } = event.detail || {};
      syncState(favoriteMode);
    });

    // همگام‌سازی اولیه در صورتی که app.js قبل از این اسکریپت اجرا شده باشد
    const favEl = document.getElementById('favorites-only');
    syncState(favEl?.getAttribute('aria-pressed') === 'true');
  }
})();

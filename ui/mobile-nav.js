/* نوار ناوبری پایین صفحه در نسخهٔ موبایل (mobile navbar)
   در دسکتاپ پنهان است و در موبایل (<= 739px) دسترسی سریع به خانه، فیلترها، جستجو، علاقه‌مندی و سبد خرید می‌دهد. */
(() => {
  'use strict';

  const isArchive = Boolean(document.getElementById('products'));
  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

  const homeItem = isArchive
    ? `<button class="mobile-nav-item is-active" type="button" data-nav="home" aria-current="page">
        <span class="mobile-nav-icon">${icon('home')}</span>
        <span class="mobile-nav-label">خانه</span>
      </button>`
    : `<a class="mobile-nav-item" href="index.html" data-nav="home">
        <span class="mobile-nav-icon">${icon('home')}</span>
        <span class="mobile-nav-label">خانه</span>
      </a>`;

  const filtersItem = isArchive
    ? `<button class="mobile-nav-item" type="button" data-nav="filters" aria-controls="filters" aria-expanded="false">
        <span class="mobile-nav-icon">${icon('filter')}</span>
        <span class="mobile-nav-label">فیلترها</span>
      </button>`
    : `<a class="mobile-nav-item" href="index.html?filters=open#catalog" data-nav="filters">
        <span class="mobile-nav-icon">${icon('filter')}</span>
        <span class="mobile-nav-label">فیلترها</span>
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
      ${filtersItem}
      ${searchItem}
      ${favoritesItem}
      ${cartItem}
    </nav>`);

  const nav = document.querySelector('.mobile-navbar');
  const homeBtn = nav.querySelector('[data-nav="home"]');
  const filtersBtn = nav.querySelector('[data-nav="filters"]');
  const favoritesBtn = nav.querySelector('[data-nav="favorites"]');

  if (isArchive) {
    nav.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-nav]');
      if (!btn || btn.dataset.nav === 'cart') return;
      window.dispatchEvent(new CustomEvent('sakaw:nav-action', { detail: { action: btn.dataset.nav } }));
    });

    const syncState = (filtersOpen, favoriteMode) => {
      const homeActive = !favoriteMode && !filtersOpen;
      homeBtn.classList.toggle('is-active', homeActive);
      if (homeActive) homeBtn.setAttribute('aria-current', 'page');
      else homeBtn.removeAttribute('aria-current');

      filtersBtn.classList.toggle('is-active', Boolean(filtersOpen));
      filtersBtn.setAttribute('aria-expanded', String(Boolean(filtersOpen)));

      favoritesBtn.classList.toggle('is-active', Boolean(favoriteMode));
      favoritesBtn.setAttribute('aria-pressed', String(Boolean(favoriteMode)));
    };

    window.addEventListener('sakaw:ui-sync', (event) => {
      const { filtersOpen = false, favoriteMode = false } = event.detail || {};
      syncState(filtersOpen, favoriteMode);
    });

    // همگام‌سازی اولیه در صورتی که app.js قبل از این اسکریپت اجرا شده باشد
    const filtersEl = document.getElementById('filters');
    const favEl = document.getElementById('favorites-only');
    syncState(filtersEl ? !filtersEl.hidden : false, favEl?.getAttribute('aria-pressed') === 'true');
  }
})();

/* باکس خرید سریع موبایل — شامل قیمت، انتخاب رنگ، انتخاب سایز و دکمهٔ خرید
   در نسخهٔ موبایل با زدن «انتخاب و خرید» روی هر کارت محصول باز می‌شود. */
(() => {
  'use strict';

  const items = window.SAKAW_PRODUCTS || [];
  const labels = window.SAKAW_LABELS || {};
  const colorSwatches = window.SAKAW_COLOR_SWATCHES || { black: '#131319', white: '#f7f7fa', yellow: '#f9ce45', gray: '#a1a7b0', red: '#db5659' };
  const lightColors = new Set(['white', 'yellow', 'gray']);
  const byId = new Map(items.map((item) => [item.id, item]));
  const number = new Intl.NumberFormat('fa-IR');
  const priceNumber = new Intl.NumberFormat('fa-IR', { useGrouping: 'always' });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;

  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

  document.body.insertAdjacentHTML('beforeend', `
    <div class="quick-buy-root" id="quick-buy" hidden>
      <div class="quick-buy-overlay" data-qb-close></div>
      <section class="quick-buy-box" role="dialog" aria-modal="true" aria-labelledby="qb-title" tabindex="-1">
        <div class="quick-buy-handle" aria-hidden="true"></div>
        <header class="quick-buy-head">
          <img class="quick-buy-thumb" data-qb-img alt="" width="64" height="76">
          <div class="quick-buy-meta">
            <p class="quick-buy-cat" data-qb-cat></p>
            <h2 id="qb-title" data-qb-title></h2>
            <a class="quick-buy-link" data-qb-link href="#">مشاهدهٔ صفحهٔ محصول</a>
          </div>
          <button class="icon-button quick-buy-close" type="button" data-qb-close aria-label="بستن باکس خرید">${icon('x')}</button>
        </header>

        <div class="quick-buy-price">
          <div class="quick-buy-price-row">
            <strong class="now" data-qb-price></strong>
            <del data-qb-original></del>
            <span class="quick-buy-discount" data-qb-discount dir="ltr"></span>
          </div>
          <span class="quick-buy-savings" data-qb-savings></span>
        </div>

        <fieldset class="detail-option color-picker quick-buy-section">
          <legend>انتخاب رنگ: <span class="option-value" data-qb-color-label></span></legend>
          <div class="color-buttons" data-qb-colors role="group" aria-label="انتخاب رنگ"></div>
        </fieldset>

        <fieldset class="detail-option size-picker quick-buy-section" data-qb-size-picker>
          <legend>انتخاب سایز: <span class="option-value" data-qb-size-label></span></legend>
          <div class="size-buttons" data-qb-sizes role="group" aria-label="انتخاب سایز"></div>
          <p class="quick-buy-hint" data-qb-hint hidden>لطفاً ابتدا سایز مورد نظر را انتخاب کنید.</p>
        </fieldset>

        <div class="quick-buy-actions">
          <button class="primary quick-buy-submit" type="button" data-qb-submit>${icon('bag')} خرید و افزودن به سبد</button>
        </div>
      </section>
    </div>`);

  const page = document.querySelector('.page');
  const root = document.getElementById('quick-buy');
  const box = root.querySelector('.quick-buy-box');
  const overlay = root.querySelector('.quick-buy-overlay');
  const imgEl = root.querySelector('[data-qb-img]');
  const catEl = root.querySelector('[data-qb-cat]');
  const titleEl = root.querySelector('[data-qb-title]');
  const linkEl = root.querySelector('[data-qb-link]');
  const priceEl = root.querySelector('[data-qb-price]');
  const originalEl = root.querySelector('[data-qb-original]');
  const discountEl = root.querySelector('[data-qb-discount]');
  const savingsEl = root.querySelector('[data-qb-savings]');
  const colorLabelEl = root.querySelector('[data-qb-color-label]');
  const colorsEl = root.querySelector('[data-qb-colors]');
  const sizePickerEl = root.querySelector('[data-qb-size-picker]');
  const sizeLabelEl = root.querySelector('[data-qb-size-label]');
  const sizesEl = root.querySelector('[data-qb-sizes]');
  const hintEl = root.querySelector('[data-qb-hint]');
  const submitBtn = root.querySelector('[data-qb-submit]');

  let isOpen = false;
  let activeProduct = null;
  let selectedColor = null;
  let selectedSize = null;
  let lastFocus = null;
  let timeline = null;
  let generation = 0;

  const clearArtifacts = (el) => {
    ['transform', 'translate', 'rotate', 'scale', 'opacity'].forEach((prop) => el.style.removeProperty(prop));
  };

  function setOpenState(open) {
    isOpen = open;
    const mobileNav = document.querySelector('.mobile-navbar');
    document.documentElement.classList.toggle('quick-buy-open', open);
    document.body.classList.toggle('quick-buy-open', open);
    if (page) page.inert = open;
    if (mobileNav) mobileNav.inert = open;
  }

  function renderProduct(product) {
    activeProduct = product;
    const availableColors = Array.isArray(product.colors) && product.colors.length ? product.colors : [product.color];
    selectedColor = availableColors[0];
    selectedSize = null;

    imgEl.src = `assets/${product.id}.webp`;
    imgEl.alt = product.title;
    catEl.textContent = `${labels[product.audience] || ''} · ${labels[product.type] || ''}`;
    titleEl.textContent = product.title;
    linkEl.href = `product.html?id=${product.id}`;
    priceEl.innerHTML = `${priceNumber.format(product.price)} <small>تومان</small>`;
    originalEl.textContent = priceNumber.format(product.original);
    discountEl.textContent = `${number.format(product.discount)}٪`;
    savingsEl.textContent = `شما ${priceNumber.format(product.original - product.price)} تومان صرفه‌جویی می‌کنید`;

    colorLabelEl.textContent = labels[selectedColor] || selectedColor;
    colorsEl.innerHTML = availableColors.map((color) => {
      const label = labels[color] || color;
      const tone = lightColors.has(color) ? 'light' : 'dark';
      return `<button type="button" class="color-btn" data-color="${color}" data-tone="${tone}" aria-label="رنگ ${label}" aria-pressed="${color === selectedColor}" title="${label}">
        <span class="color-dot" style="--swatch:${colorSwatches[color] || '#888'}">${icon('check')}</span>
        <span class="color-name">${label}</span>
      </button>`;
    }).join('');

    sizeLabelEl.textContent = '';
    hintEl.hidden = true;
    sizePickerEl.classList.remove('needs-selection');
    sizesEl.innerHTML = product.sizes.map((size) => `<button type="button" class="size-btn" data-size="${size}" aria-pressed="false">${size}</button>`).join('');
  }

  function open(productId, trigger) {
    const product = byId.get(productId);
    if (!product) return;
    generation += 1;
    lastFocus = trigger || document.activeElement;
    renderProduct(product);
    root.hidden = false;
    [box, overlay].forEach(clearArtifacts);
    setOpenState(true);

    timeline?.kill();
    if (gsap && !reduceMotion) {
      timeline = gsap.timeline()
        .fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.26, ease: 'power2.out' }, 0)
        .fromTo(box, { yPercent: 18, scale: 0.96, opacity: 0 }, {
          yPercent: 0, scale: 1, opacity: 1, duration: 0.38, ease: 'power3.out', clearProps: 'opacity,transform',
        }, 0.02);
    }
    box.focus({ preventScroll: true });
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    const run = ++generation;
    setOpenState(false);

    const finish = () => {
      if (run !== generation) return;
      root.hidden = true;
      [box, overlay].forEach(clearArtifacts);
      if (restoreFocus && lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    };

    timeline?.kill();
    if (!gsap || reduceMotion) {
      finish();
      return;
    }
    timeline = gsap.timeline({ onComplete: finish })
      .to(overlay, { opacity: 0, duration: 0.2, ease: 'power2.in' }, 0)
      .to(box, { yPercent: 16, scale: 0.96, opacity: 0, duration: 0.24, ease: 'power3.in' }, 0);
  }

  colorsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.color-btn');
    if (!btn) return;
    selectedColor = btn.dataset.color;
    colorLabelEl.textContent = labels[selectedColor] || selectedColor;
    colorLabelEl.hidden = true;
    colorsEl.querySelectorAll('.color-btn').forEach((el) => el.setAttribute('aria-pressed', String(el === btn)));
  });

  sizesEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.size-btn');
    if (!btn) return;
    selectedSize = btn.dataset.size;
    sizeLabelEl.textContent = selectedSize;
    hintEl.hidden = true;
    sizePickerEl.classList.remove('needs-selection');
    sizesEl.querySelectorAll('.size-btn').forEach((el) => el.setAttribute('aria-pressed', String(el === btn)));
  });

  submitBtn.addEventListener('click', () => {
    if (!activeProduct) return;
    if (!selectedSize) {
      hintEl.hidden = false;
      sizePickerEl.classList.add('needs-selection');
      (sizesEl.querySelector('.size-btn') || sizesEl).focus();
      return;
    }
    const detail = { id: activeProduct.id, size: selectedSize, color: selectedColor };
    const origin = lastFocus;
    close({ restoreFocus: false });
    if (origin && origin.isConnected) origin.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent('sakaw:add-to-cart', { detail }));
  });

  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-qb-close]')) {
      event.preventDefault();
      close();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      close();
    }
  });

  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !isOpen) return;
    const focusable = [...box.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')]
      .filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('sakaw:quick-buy', (event) => {
    const { id, trigger } = event.detail || {};
    if (id) open(id, trigger);
  });
})();

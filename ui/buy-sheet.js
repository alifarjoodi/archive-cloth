/* باکس خرید محصول به‌صورت شیت ثابت در موبایل (product.html)
   فقط در عرض‌های موبایل (<= 739px):
   - نوار خرید چسبیده به بالای نوبار موبایل: باکس قیمت (راست، بزرگ‌تر)،
     دکمهٔ انتخاب رنگ (وسط) و دکمهٔ «سبد خرید» (چپ، بزرگ‌تر).
   - آیکون تغییر رنگ شناور (فلش) حذف شده است؛ با کلیک روی رنگ انتخابی در نوار خرید،
     «نوار انتخاب رنگ» دقیقاً بالای همان نوار خرید (بالای باکس قیمت و سبد خرید) باز
     و با کلیک دوباره بسته می‌شود؛ با اسکرول کردن صفحه هم مخفی می‌شود.
   - با کلیک روی «سبد خرید»، باکس خرید (قیمت + رنگ + سایز + خرید) به‌صورت شیت باز می‌شود.
   الگوی کامپوننت‌ها از shadcn/ui (Popover/Dialog/Sheet) و انیمیشن‌ها با GSAP؛
   دسکتاپ دست‌نخورده می‌ماند. */
(() => {
  'use strict';

  const buyBox = document.getElementById('detail-buy-box');
  const productDetail = document.getElementById('product-detail');
  if (!buyBox || !productDetail) return; // صفحهٔ محصول نیست

  // محصولی پیدا نشده؟ باکس و نوار ثابت نمایش داده نمی‌شوند
  if (productDetail.hidden) return;

  const mobile = window.matchMedia('(max-width: 739px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const gsap = window.gsap;
  const page = document.querySelector('.page');

  // فعال‌سازی حالت شیت در CSS (تا بدون JS باکس درون‌خطی بماند و چیزی مخفی نشود)
  document.body.classList.add('buy-sheet-js');

  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

  // ——— نوار خرید ثابت + دکمهٔ رنگ + نوار بالای رنگ ———
  // ترتیب در RTL: باکس قیمت (راست) | دکمهٔ رنگ (وسط) | سبد خرید (چپ)
  document.body.insertAdjacentHTML('beforeend', `
    <div class="buy-sheet-overlay" data-buy-sheet-close hidden></div>
    <div class="buy-bar" role="region" aria-label="نوار خرید محصول">
      <div class="buy-bar-price">
        <strong class="buy-bar-now" data-buy-price></strong>
        <del data-buy-original></del>
      </div>
      <button class="buy-bar-color" type="button" data-buy-color aria-haspopup="true" aria-controls="buy-color-bar" aria-expanded="false" aria-label="تغییر رنگ محصول">
        <span class="buy-bar-dot" data-buy-dot aria-hidden="true"></span>
        <span class="buy-bar-color-label" data-buy-color-label></span>
        ${icon('chevron')}
      </button>
      <button class="buy-bar-cart" type="button" aria-haspopup="dialog" aria-controls="detail-buy-box" aria-expanded="false">
        ${icon('bag')}
        <span>سبد خرید</span>
      </button>
    </div>
    <div class="buy-color-bar" id="buy-color-bar" role="group" aria-label="رنگ‌های محصول" hidden>
      <div class="buy-color-bar-head">
        <span class="buy-color-bar-title">انتخاب رنگ</span>
        <button class="icon-button buy-color-bar-close" type="button" data-buy-color-close aria-label="بستن نوار رنگ">${icon('x')}</button>
      </div>
      <div class="buy-color-bar-inner" data-buy-color-list></div>
    </div>`);

  const overlay = document.querySelector('.buy-sheet-overlay');
  const bar = document.querySelector('.buy-bar');
  const cartBtn = bar.querySelector('.buy-bar-cart');
  const priceEl = bar.querySelector('[data-buy-price]');
  const originalEl = bar.querySelector('[data-buy-original]');
  const colorBtn = bar.querySelector('.buy-bar-color');
  const dotEl = bar.querySelector('[data-buy-dot]');
  const colorLabelEl = bar.querySelector('[data-buy-color-label]');
  const chevronEl = colorBtn.querySelector('svg:last-child');
  if (chevronEl) chevronEl.classList.add('buy-bar-chevron');
  const colorBar = document.getElementById('buy-color-bar');
  const colorList = colorBar.querySelector('[data-buy-color-list]');
  const mobileNav = () => document.querySelector('.mobile-navbar');
  colorBar.inert = true; // نوار بالای رنگ در ابتدا بسته است

  // قیمت نوار از باکس خرید خوانده می‌شود (product.js قبل از این اجرا شده است)
  const priceSource = document.getElementById('detail-price');
  const originalSource = document.getElementById('detail-original');
  if (priceSource) priceEl.innerHTML = priceSource.innerHTML;
  if (originalSource) originalEl.textContent = originalSource.textContent;

  // رنگ‌های محصول از دکمه‌های رنگ باکس خرید خوانده می‌شوند
  const colorButtonsEl = document.getElementById('color-buttons');
  const colorButtons = colorButtonsEl ? [...colorButtonsEl.querySelectorAll('.color-btn')] : [];
  const colors = colorButtons.map((btn) => {
    const dot = btn.querySelector('.color-dot');
    const swatch = dot ? getComputedStyle(dot).getPropertyValue('--swatch').trim() : '';
    const label = btn.querySelector('.color-name')?.textContent || btn.dataset.color;
    return {
      color: btn.dataset.color,
      label,
      swatch: swatch || '#888',
      tone: btn.dataset.tone || 'dark',
      selected: btn.getAttribute('aria-pressed') === 'true',
    };
  });

  // نوار بالای رنگ: همهٔ رنگ‌ها به‌صورت قابل انتخاب
  colorList.innerHTML = colors.map((c) => `
    <button type="button" class="buy-color-chip" data-chip-color="${c.color}" data-tone="${c.tone}"
      aria-pressed="${c.selected}" aria-label="رنگ ${c.label}" title="${c.label}">
      <span class="buy-color-chip-dot" style="--swatch:${c.swatch}">${icon('check')}</span>
      <span class="buy-color-chip-name">${c.label}</span>
    </button>`).join('');

  let selectedColor = (colors.find((c) => c.selected) || colors[0] || {}).color || null;

  function syncBarColor(color, label, swatch) {
    if (!color) return;
    selectedColor = color;
    if (swatch) dotEl.style.setProperty('--swatch', swatch);
    if (label) {
      colorLabelEl.textContent = label;
      colorBtn.setAttribute('aria-label', `تغییر رنگ محصول (رنگ فعلی: ${label})`);
    }
    // وضعیت انتخاب در نوار بالای رنگ
    colorList.querySelectorAll('.buy-color-chip').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.chipColor === color));
    });
  }

  // مقدار اولیه از باکس خرید
  const initial = colors.find((c) => c.selected) || colors[0];
  if (initial) syncBarColor(initial.color, initial.label, initial.swatch);

  // همگام‌سازی دوطرفه: انتخاب رنگ داخل شیت -> نوار خرید
  window.addEventListener('sakaw:color-change', (event) => {
    const { color, label, swatch } = event.detail || {};
    if (color) syncBarColor(color, label, swatch);
  });

  // انتخاب رنگ از نوار بالا -> باکس خرید (product.js) و بستن نوار
  colorList.addEventListener('click', (event) => {
    const chip = event.target.closest('.buy-color-chip');
    if (!chip) return;
    const color = chip.dataset.chipColor;
    const found = colors.find((c) => c.color === color);
    if (found) syncBarColor(found.color, found.label, found.swatch);
    window.dispatchEvent(new CustomEvent('sakaw:select-color', { detail: { color } }));
    closeColorBar(); // پس از انتخاب، نوار بالا بسته می‌شود
  });

  // ——— وضعیت شیت خرید ———
  let isOpen = false;
  let isColorBarOpen = false;
  let lastFocus = null;
  let timeline = null;
  let colorBarTimeline = null;
  let generation = 0; // جلوگیری از تداخل انیمیشن بستنِ نیمه‌کاره با باز شدن دوباره

  const clearArtifacts = (el) => {
    if (!el) return;
    ['transform', 'translate', 'rotate', 'scale', 'opacity'].forEach((prop) => el.style.removeProperty(prop));
  };

  const cartLocksPage = () => (
    document.documentElement.classList.contains('cart-open')
    || document.documentElement.classList.contains('quick-buy-open')
  );

  function setOpenState(open) {
    isOpen = open;
    cartBtn.setAttribute('aria-expanded', String(open));
    const nav = mobileNav();
    if (open) {
      document.documentElement.classList.add('buy-sheet-open');
      document.body.classList.add('buy-sheet-open');
      if (page) page.inert = true;
      if (nav) nav.inert = true;
      bar.inert = true;
      colorBar.inert = true;
      return;
    }
    // قفل اسکرول/اینرت صفحه فقط وقتی کشوی سبد یا باکس خرید سریع باز نیست آزاد می‌شود
    // (در جریان «افزودن به سبد»، کشوی سبد باز می‌شود و قفل صفحه را در اختیار می‌گیرد)
    const locked = cartLocksPage();
    if (page) page.inert = locked;
    if (nav) nav.inert = locked;
    bar.inert = false;
    colorBar.inert = !isColorBarOpen; // نوار بالای رنگِ بسته نباید فوکوس‌پذیر باشد
  }

  function animateOpen() {
    timeline?.kill();
    if (!hasGSAP || reduceMotion) {
      [buyBox, overlay].forEach(clearArtifacts);
      return;
    }
    timeline = gsap.timeline()
      .fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0)
      .fromTo(buyBox, { y: 56, scale: 0.97, opacity: 0 }, {
        y: 0, scale: 1, opacity: 1, duration: 0.44, ease: 'power3.out', clearProps: 'opacity,transform',
      }, 0.04);
  }

  function finishClose(run) {
    if (run !== generation) return;
    document.documentElement.classList.remove('buy-sheet-open');
    document.body.classList.remove('buy-sheet-open');
    overlay.hidden = true;
    [buyBox, overlay].forEach(clearArtifacts);
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }

  function open() {
    if (isOpen || !mobile.matches || productDetail.hidden) return;
    generation += 1;
    lastFocus = document.activeElement;
    closeColorBar({ animate: false });
    overlay.hidden = false;
    [buyBox, overlay].forEach(clearArtifacts);
    setOpenState(true);
    animateOpen();
    buyBox.focus({ preventScroll: true });
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    const run = ++generation;
    if (!restoreFocus) lastFocus = null;
    // setOpenState قفل صفحه را فقط وقتی کشوی سبد یا باکس خرید سریع باز است نگه می‌دارد
    setOpenState(false);
    timeline?.kill();
    if (!hasGSAP || reduceMotion) { finishClose(run); return; }
    timeline = gsap.timeline({ onComplete: () => finishClose(run) })
      .to(overlay, { opacity: 0, duration: 0.22, ease: 'power2.in' }, 0)
      .to(buyBox, { y: 44, scale: 0.96, opacity: 0, duration: 0.26, ease: 'power3.in' }, 0);
  }

  // ——— نوار انتخاب رنگ بالای نوار خرید (Popover/Sheet به سبک shadcn/ui) ———
  // با کلیک روی دکمهٔ رنگ در نوار خرید باز/بسته می‌شود، درست بالای باکس قیمت و
  // دکمهٔ سبد خرید قرار می‌گیرد و با اسکرول کردن صفحه مخفی می‌شود.
  function setColorBarOpen(open, { animate = true } = {}) {
    if (isColorBarOpen === open) return;
    isColorBarOpen = open;
    colorBtn.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('buy-colors-open', open);
    document.body.classList.toggle('buy-colors-open', open);
    if (!isOpen) colorBar.inert = !open; // نوار بسته نباید فوکوس‌پذیر باشد
    if (open) watchScroll();
    else unwatchScroll();

    colorBarTimeline?.kill();
    if (open) {
      colorBar.hidden = false;
      clearArtifacts(colorBar);
      if (!hasGSAP || reduceMotion || !animate) return;
      colorBarTimeline = gsap.fromTo(colorBar, { y: 18, scale: 0.97, opacity: 0 }, {
        y: 0, scale: 1, opacity: 1, duration: 0.34, ease: 'power3.out', clearProps: 'opacity,transform',
      });
      return;
    }
    if (!hasGSAP || reduceMotion || !animate) {
      colorBar.hidden = true;
      clearArtifacts(colorBar);
      return;
    }
    colorBarTimeline = gsap.timeline({
      onComplete: () => {
        if (!isColorBarOpen) {
          colorBar.hidden = true;
          clearArtifacts(colorBar);
        }
      },
    }).to(colorBar, { y: 14, scale: 0.97, opacity: 0, duration: 0.24, ease: 'power2.in', clearProps: 'opacity,transform' });
  }

  function closeColorBar({ animate = true } = {}) {
    if (!isColorBarOpen) return;
    setColorBarOpen(false, { animate });
  }

  // با اسکرول صفحه، نوار رنگ مخفی (بسته) می‌شود.
  // اسکرول افقی داخل خود نوار (برای دیدن رنگ‌های بیشتر) آن را نمی‌بندد.
  function hideColorBarOnScroll(event) {
    if (!isColorBarOpen) return;
    const fixed = event && event.currentTarget === window; // رویداد scroll یعنی صفحه اسکرول شده
    const target = event && event.target;
    if (!fixed && target && target.nodeType === 1 && colorBar.contains(target)) return;
    closeColorBar();
  }

  function watchScroll() {
    window.addEventListener('scroll', hideColorBarOnScroll, { passive: true });
    window.addEventListener('wheel', hideColorBarOnScroll, { passive: true });
    window.addEventListener('touchmove', hideColorBarOnScroll, { passive: true });
  }

  function unwatchScroll() {
    window.removeEventListener('scroll', hideColorBarOnScroll);
    window.removeEventListener('wheel', hideColorBarOnScroll);
    window.removeEventListener('touchmove', hideColorBarOnScroll);
  }

  function toggleColorBar() {
    if (isOpen || !mobile.matches) return;
    setColorBarOpen(!isColorBarOpen);
  }

  colorBtn.addEventListener('click', toggleColorBar);
  colorBar.querySelector('[data-buy-color-close]')?.addEventListener('click', () => {
    closeColorBar();
    colorBtn.focus({ preventScroll: true });
  });

  // کلیک بیرون از دکمهٔ رنگ و نوار بالا، نوار را می‌بندد
  document.addEventListener('click', (event) => {
    if (!isColorBarOpen) return;
    if (event.target.closest('.buy-bar-color, .buy-color-bar')) return;
    closeColorBar();
  }, true);

  // ——— رویدادهای شیت ———
  cartBtn.addEventListener('click', () => {
    if (isOpen) close();
    else open();
  });

  buyBox.querySelector('[data-buy-sheet-close]')?.addEventListener('click', () => close());
  overlay.addEventListener('click', () => close());

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Escape' && isColorBarOpen) {
      event.preventDefault();
      closeColorBar();
      colorBtn.focus({ preventScroll: true });
      return;
    }
    if (event.key !== 'Tab' || !isOpen) return;
    // قفل فوکوس داخل شیت (مثل Dialog در shadcn/ui)
    const focusable = [...buyBox.querySelectorAll('a[href], button:not([disabled]), input, select, [tabindex="0"]')]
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

  // «خرید و افزودن به سبد»: کشوی سبد باز می‌شود و قفل صفحه را در اختیار می‌گیرد؛
  // شیت فقط بصری بسته می‌شود (setOpenState قفل را نگه می‌دارد چون cart-open فعال است)
  window.addEventListener('sakaw:add-to-cart', () => {
    closeColorBar({ animate: false });
    if (isOpen) close({ restoreFocus: false });
  });

  // همگام‌سازی معناشناسی دیالوگ با عرض صفحه (در دسکتاپ باکس درون‌خطی می‌ماند)
  function syncBreakpoint() {
    if (mobile.matches) {
      buyBox.setAttribute('role', 'dialog');
      buyBox.setAttribute('aria-modal', 'true');
      return;
    }
    buyBox.removeAttribute('role');
    buyBox.removeAttribute('aria-modal');
    closeColorBar({ animate: false });
    if (isOpen) {
      // شیت فقط موبایل است؛ با تغییر عرض صفحه بدون انیمیشن بسته می‌شود
      generation += 1;
      setOpenState(false);
      overlay.hidden = true;
      [buyBox, overlay].forEach(clearArtifacts);
      document.documentElement.classList.remove('buy-sheet-open');
      document.body.classList.remove('buy-sheet-open');
      lastFocus = null;
    }
  }
  if (mobile.addEventListener) mobile.addEventListener('change', syncBreakpoint);
  else mobile.addListener(syncBreakpoint);
  syncBreakpoint();

  // ورود ملایم نوار خرید هنگام بارگذاری صفحه
  if (hasGSAP && !reduceMotion && mobile.matches) {
    gsap.fromTo(bar, { y: 18, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.5, delay: 0.15, ease: 'power3.out', clearProps: 'opacity,transform',
    });
  }
})();

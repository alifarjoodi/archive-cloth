/* سبد خرید ساکاو — کشوی خرید (دسکتاپ: Sheet سمت چپ / موبایل: Dialog وسط صفحه)
   الگوی کامپوننت‌ها از shadcn/ui، انیمیشن‌ها با GSAP؛ اقلام در localStorage. */
(() => {
  'use strict';

  const CART_KEY = 'sakaw-cart';
  const number = new Intl.NumberFormat('fa-IR');
  const priceNumber = new Intl.NumberFormat('fa-IR', { useGrouping: 'always' });
  const labels = window.SAKAW_LABELS || {};
  const colorSwatches = window.SAKAW_COLOR_SWATCHES || { black: '#131319', white: '#f7f7fa', yellow: '#f9ce45', gray: '#a1a7b0', red: '#db5659' };
  const items = window.SAKAW_PRODUCTS || [];
  const byId = new Map(items.map((item) => [item.id, item]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 739px)');
  const hasGSAP = typeof window.gsap !== 'undefined';
  const gsap = window.gsap;

  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const toman = (value) => `${priceNumber.format(value)} <small>تومان</small>`;
  const clampQty = (value) => Math.min(99, Math.max(1, Number.parseInt(value, 10) || 1));

  // ——— دکمهٔ شناور پایین سمت چپ (در موبایل فقط آیکن، در دسکتاپ با برچسب) ———
  document.body.insertAdjacentHTML('beforeend', `
    <button class="cart-fab" type="button" aria-controls="cart" aria-expanded="false" aria-haspopup="dialog">
      <span class="cart-fab-icon">${icon('bag')}<span class="cart-count" data-cart-count hidden></span></span>
      <span class="cart-fab-label">سبد خرید</span>
    </button>`);
  const fab = document.querySelector('.cart-fab');

  // ——— کشو + دیالوگ ———
  document.body.insertAdjacentHTML('beforeend', `
    <div class="cart-root" id="cart" hidden>
      <div class="cart-overlay" data-cart-close></div>
      <section class="cart-sheet" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1">
        <header class="cart-head">
          <div>
            <h2 id="cart-title">سبد خرید</h2>
            <p class="cart-count-label" data-cart-label></p>
          </div>
          <button class="icon-button cart-close" type="button" data-cart-close aria-label="بستن سبد خرید">${icon('x')}</button>
        </header>
        <div class="cart-body" data-cart-body>
          <div class="cart-lines" data-cart-lines></div>
          <div class="cart-empty" data-cart-empty>
            ${icon('bag')}
            <p>سبد خرید شما خالی است.</p>
            <a class="primary cart-empty-link" href="index.html#catalog" data-cart-close>دیدن محصولات آرشیو</a>
          </div>
        </div>
        <footer class="cart-foot" data-cart-foot>
          <div class="cart-total"><span>جمع سبد خرید</span><strong data-cart-total></strong></div>
          <p class="cart-note">هزینهٔ ارسال در مرحلهٔ بعد محاسبه می‌شود.</p>
          <button class="primary cart-checkout" type="button" data-cart-checkout>ادامه برای پرداخت ${icon('arrow')}</button>
        </footer>
      </section>
      <div class="toast" role="status" aria-live="polite" hidden></div>
    </div>`);

  const page = document.querySelector('.page');
  const headerCart = document.querySelector('.header-cart');
  const root = document.getElementById('cart');
  const panel = root.querySelector('.cart-sheet');
  const overlay = root.querySelector('.cart-overlay');
  const linesEl = root.querySelector('[data-cart-lines]');
  const emptyEl = root.querySelector('[data-cart-empty]');
  const footEl = root.querySelector('[data-cart-foot]');
  const labelEl = root.querySelector('[data-cart-label]');
  const totalEl = root.querySelector('[data-cart-total]');
  const toastEl = root.querySelector('.toast');

  let toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2800);
  }

  // ——— وضعیت ———
  function resolveColor(product, color) {
    const valid = Array.isArray(product.colors) && product.colors.length ? product.colors : [product.color];
    return valid.includes(color) ? color : product.color;
  }

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(saved)) return [];
      return saved
        .filter((line) => line && byId.has(line.id))
        .map((line) => {
          const product = byId.get(line.id);
          return {
            id: line.id,
            size: String(line.size || product.sizes[0]),
            color: resolveColor(product, line.color),
            qty: clampQty(line.qty),
          };
        });
    } catch { return []; }
  }
  let cart = readCart();
  const save = () => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* حافظه اختیاری است */ }
    syncBadges();
    window.dispatchEvent(new CustomEvent('sakaw:cart-change', { detail: { total: totals() } }));
  };

  const keyOf = (line) => `${line.id}|${line.size}|${line.color}`;
  const totals = () => ({
    qty: cart.reduce((sum, line) => sum + line.qty, 0),
    price: cart.reduce((sum, line) => sum + byId.get(line.id).price * line.qty, 0),
  });

  function pop(target, from = 0.6) {
    if (!gsap || reduceMotion || !target) return;
    gsap.fromTo(target, { scale: from }, { scale: 1, duration: 0.38, ease: 'back.out(2.4)', clearProps: 'scale' });
  }

  function bumpFab() {
    if (!gsap || reduceMotion) return;
    if (mobile.matches) {
      const mobileBadge = document.querySelector('.mobile-nav-cart .cart-count');
      pop(mobileBadge, 0.35);
      return;
    }
    const badge = fab.querySelector('.cart-count');
    gsap.fromTo(fab, { y: 0 }, { y: -5, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.inOut', clearProps: 'opacity,transform' });
    gsap.fromTo(fab.querySelector('.cart-fab-icon'), { rotate: -10 }, {
      rotate: 0, duration: 0.55, ease: 'elastic.out(1, .45)', clearProps: 'opacity,transform',
    });
    pop(badge, 0.35);
  }

  function lineMarkup(line) {
    const product = byId.get(line.id);
    const last = line.qty === 1;
    const colorLabel = labels[line.color] || line.color;
    const swatch = colorSwatches[line.color] || '#888';
    return `<article class="cart-line" data-key="${keyOf(line)}">
      <img src="assets/${product.id}.webp" alt="" width="64" height="76">
      <div class="cart-line-info">
        <a class="cart-line-title" href="product.html?id=${product.id}" title="${product.title}">${product.title}</a>
        <p class="cart-line-meta">
          <span class="cart-line-color"><i class="cart-color-dot" style="--swatch:${swatch}"></i>${colorLabel}</span> · سایز ${line.size}
        </p>
        <div class="cart-line-bottom">
          <span class="qty" role="group" aria-label="تعداد ${product.title}">
            <button class="qty-btn" type="button" data-cart-dec aria-label="${last ? 'حذف' : 'کاهش تعداد'}">${icon(last ? 'trash' : 'minus')}</button>
            <span class="qty-value" aria-live="polite">${number.format(line.qty)}</span>
            <button class="qty-btn" type="button" data-cart-inc aria-label="افزایش تعداد">${icon('plus')}</button>
          </span>
          <span class="cart-line-price">${toman(product.price * line.qty)}</span>
        </div>
      </div>
      <button class="cart-line-remove" type="button" data-cart-remove aria-label="حذف ${product.title} از سبد">${icon('x')}</button>
    </article>`;
  }

  function syncBadges() {
    const { qty } = totals();
    document.querySelectorAll('[data-cart-count]').forEach((element) => {
      element.textContent = number.format(qty);
      element.hidden = qty === 0;
    });
    labelEl.textContent = qty ? `${number.format(qty)} کالا در سبد شما` : 'هنوز چیزی به سبد اضافه نشده';
  }

  function render() {
    syncBadges();
    const { price } = totals();
    emptyEl.hidden = cart.length > 0;
    footEl.hidden = cart.length === 0;
    linesEl.innerHTML = cart.map(lineMarkup).join('');
    totalEl.innerHTML = toman(price);
  }

  // ——— باز و بسته کردن ———
  let isOpen = false;
  let lastFocus = null;
  let timeline = null;
  let generation = 0; // جلوگیری از تداخل انیمیشن بستنِ نیمه‌کاره با باز شدن دوباره

  function setOpenState(open) {
    isOpen = open;
    const mobileNav = document.querySelector('.mobile-navbar');
    const mobileCartTriggers = document.querySelectorAll('[data-cart-open]');
    [fab, headerCart, ...mobileCartTriggers].forEach((element) => element?.setAttribute('aria-expanded', String(open)));
    // جای اسکرول‌بار را نگه می‌داریم تا صفحه هنگام قفل‌شدن جابه‌جا نشود (در RTL اسکرول‌بار سمت چپ است)
    if (open) {
      const rootEl = document.documentElement;
      const gutter = window.innerWidth - rootEl.clientWidth;
      rootEl.style.setProperty('--cart-gutter', `${gutter}px`);
    }
    document.documentElement.classList.toggle('cart-open', open);
    // در iOS قفل اسکرول فقط با overflow روی body جواب می‌دهد
    document.body.classList.toggle('cart-open', open);
    if (page) page.inert = open;
    [fab, headerCart, mobileNav].forEach((element) => { if (element) element.inert = open; });
  }

  // کلیک روی لینک محصول در سبد، بدون بستن ناگهانی به صفحهٔ محصول می‌رود
  root.addEventListener('click', (event) => {
    if (event.target.closest('.cart-line-title')) close({ restoreFocus: false });
  }, true);

  function animateOpen() {
    timeline?.kill();
    if (!gsap || reduceMotion) return;
    const inner = [
      ...panel.querySelectorAll('.cart-head > *'),
      ...panel.querySelectorAll('.cart-foot:not([hidden]) > *'),
      ...panel.querySelectorAll('.cart-empty:not([hidden]) > *'),
      ...panel.querySelectorAll('.cart-line'),
    ];
    const from = mobile.matches
      ? { yPercent: 6, scale: 0.94, opacity: 0 }
      : { xPercent: -102, opacity: 0.4 };
    timeline = gsap.timeline()
      .fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.34, ease: 'power2.out' }, 0)
      .fromTo(panel, from, { xPercent: 0, yPercent: 0, scale: 1, opacity: 1, duration: 0.52, ease: 'power3.out' }, 0.04)
      .fromTo(inner, { opacity: 0, y: 14 }, {
        opacity: 1, y: 0, duration: 0.4, stagger: 0.03, ease: 'power2.out', clearProps: 'opacity,transform',
      }, 0.16);
  }

  function animateClose() {
    timeline?.kill();
    if (!gsap || reduceMotion) return Promise.resolve();
    const to = mobile.matches
      ? { yPercent: 7, scale: 0.94, opacity: 0 }
      : { xPercent: -102, opacity: 1 };
    return new Promise((resolve) => {
      timeline = gsap.timeline({ onComplete: resolve })
        .to(overlay, { opacity: 0, duration: 0.24, ease: 'power2.in' }, 0)
        .to(panel, { ...to, duration: 0.3, ease: 'power3.in' }, 0);
    });
  }

  const clearArtifacts = (el) => {
    ['transform', 'translate', 'rotate', 'scale', 'opacity'].forEach((prop) => el.style.removeProperty(prop));
  };

  function open() {
    if (isOpen) return;
    generation += 1;
    lastFocus = document.activeElement;
    render();
    root.hidden = false;
    // اگر دور قبلی نیمه‌کاره مانده باشد، استایل‌های GSAP پاک می‌شوند
    [panel, overlay].forEach(clearArtifacts);
    setOpenState(true);
    animateOpen();
    panel.focus({ preventScroll: true });
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    const run = ++generation;
    setOpenState(false);
    animateClose().then(() => {
      if (run !== generation) return; // در این فاصله دوباره باز شده است
      root.hidden = true;
      root.style.pointerEvents = '';
      [panel, overlay].forEach(clearArtifacts);
      if (restoreFocus && lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    });
  }

  // ——— رویدادها ———
  document.addEventListener('click', (event) => {
    // دکمهٔ شناور، دکمهٔ سبد در هدر و دکمهٔ سبد در نوار موبایل، همه با aria-controls="cart" به کشو وصل‌اند
    if (event.target.closest('.cart-fab, .header-cart, [data-cart-open]')) {
      event.preventDefault();
      open();
    }
  });

  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-cart-close]')) {
      event.preventDefault();
      close();
      return;
    }
    const lineEl = event.target.closest('.cart-line');
    const line = lineEl && cart.find((entry) => keyOf(entry) === lineEl.dataset.key);
    if (!line) return;
    const change = (delta, control) => {
      const next = line.qty + delta;
      if (next < 1) {
        removeLine(lineEl, line);
        return;
      }
      if (next > 99) return;
      line.qty = next;
      save();
      render();
      const fresh = linesEl.querySelector(`[data-key="${keyOf(line)}"]`);
      pop(fresh?.querySelector('.qty-value'), 0.55);
      fresh?.querySelector(`[data-cart-${control}]`)?.focus({ preventScroll: true });
    };
    if (event.target.closest('[data-cart-inc]')) change(1, 'inc');
    else if (event.target.closest('[data-cart-dec]')) change(-1, 'dec');
    else if (event.target.closest('[data-cart-remove]')) {
      const next = linesEl.querySelectorAll('.cart-line')[1]?.querySelector('[data-cart-remove]');
      removeLine(lineEl, line);
      requestAnimationFrame(() => (next || panel.querySelector('.cart-close')).focus({ preventScroll: true }));
    }
  });

  function removeLine(lineEl, line) {
    const commit = () => {
      cart = cart.filter((entry) => entry !== line);
      save();
      render();
    };
    if (!gsap || reduceMotion) {
      commit();
      return;
    }
    gsap.to(lineEl, {
      opacity: 0, height: 0, marginBottom: -11, paddingBlock: 0, duration: 0.26, ease: 'power2.in', onComplete: commit,
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      close();
    }
  });

  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !isOpen) return;
    const focusable = [...panel.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')]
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

  root.querySelector('[data-cart-checkout]').addEventListener('click', () => {
    toast('این یک پیش‌نمایش است؛ درگاه پرداخت هنوز متصل نشده.');
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== CART_KEY) return;
    cart = readCart();
    render();
  });

  // تغییر اندازهٔ صفحه در حین باز بودن: انیمیشن را با حالت جدید (کشو/دیالوگ) هم‌تراز کن
  const onBreakpointChange = () => { if (isOpen) animateOpen(); };
  if (mobile.addEventListener) mobile.addEventListener('change', onBreakpointChange);
  else mobile.addListener(onBreakpointChange);

  // ——— افزودن از صفحهٔ جزئیات محصول یا باکس خرید سریع ———
  window.addEventListener('sakaw:add-to-cart', (event) => {
    const { id, size, color, qty = 1 } = event.detail || {};
    const product = byId.get(id);
    if (!product) return;
    const chosenSize = String(size ?? product.sizes[0]);
    const chosenColor = resolveColor(product, color);
    const existing = cart.find((line) => line.id === id && line.size === chosenSize && line.color === chosenColor);
    if (existing) existing.qty = Math.min(99, existing.qty + clampQty(qty));
    else cart.push({ id, size: chosenSize, color: chosenColor, qty: clampQty(qty) });
    save();
    render();
    bumpFab();
    open();
    const activeLine = linesEl.querySelector(`[data-key="${keyOf({ id, size: chosenSize, color: chosenColor })}"]`);
    pop(activeLine?.querySelector('.qty-value'), 0.4);
  });

  render();
})();

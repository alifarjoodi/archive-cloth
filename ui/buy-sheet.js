/* باکس خرید محصول به‌صورت شیت ثابت در موبایل (product.html)
   فقط در عرض‌های موبایل (<= 739px): کل باکس خرید و قیمت به‌طور پیش‌فرض مخفی است و
   فقط دکمهٔ «سبد خرید» بالای نوبار موبایل ثابت می‌ماند و با اسکرول جابه‌جا نمی‌شود.
   با کلیک کاربر روی این دکمه، باکس خرید (قیمت + رنگ + سایز + خرید) به‌صورت شیت
   نمایش داده می‌شود. الگوی کامپوننت‌ها از shadcn/ui (Dialog/Sheet) و انیمیشن‌ها
   با GSAP انجام می‌شوند؛ دسکتاپ دست‌نخورده می‌ماند. */
(() => {
  'use strict';

  const buyBox = document.getElementById('detail-buy-box');
  const productDetail = document.getElementById('product-detail');
  if (!buyBox || !productDetail) return; // صفحهٔ محصول نیست

  // محصولی پیدا نشده؟ باکس و دکمهٔ ثابت نمایش داده نمی‌شوند
  if (productDetail.hidden) return;

  const mobile = window.matchMedia('(max-width: 739px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const gsap = window.gsap;
  const page = document.querySelector('.page');

  // فعال‌سازی حالت شیت در CSS (تا بدون JS باکس درون‌خطی بماند و چیزی مخفی نشود)
  document.body.classList.add('buy-sheet-js');

  // لایهٔ تاریک + دکمهٔ ثابت «سبد خرید» چسبیده به بالای نوبار موبایل
  document.body.insertAdjacentHTML('beforeend', `
    <div class="buy-sheet-overlay" data-buy-sheet-close hidden></div>
    <button class="buy-cta" type="button" aria-haspopup="dialog" aria-controls="detail-buy-box" aria-expanded="false">
      <svg aria-hidden="true"><use href="#i-bag"/></svg>
      <span>سبد خرید</span>
    </button>`);

  const overlay = document.querySelector('.buy-sheet-overlay');
  const cta = document.querySelector('.buy-cta');
  const mobileNav = () => document.querySelector('.mobile-navbar');

  let isOpen = false;
  let lastFocus = null;
  let timeline = null;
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
    cta.setAttribute('aria-expanded', String(open));
    const nav = mobileNav();
    if (open) {
      document.documentElement.classList.add('buy-sheet-open');
      document.body.classList.add('buy-sheet-open');
      if (page) page.inert = true;
      if (nav) nav.inert = true;
      cta.inert = true;
      return;
    }
    // قفل اسکرول/اینرت صفحه فقط وقتی کشوی سبد یا باکس خرید سریع باز نیست آزاد می‌شود
    // (در جریان «افزودن به سبد»، کشوی سبد باز می‌شود و قفل صفحه را در اختیار می‌گیرد)
    const locked = cartLocksPage();
    if (page) page.inert = locked;
    if (nav) nav.inert = locked;
    cta.inert = false;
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

  // ——— رویدادها ———
  cta.addEventListener('click', () => {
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

  // ورود ملایم دکمهٔ ثابت هنگام بارگذاری صفحه
  if (hasGSAP && !reduceMotion && mobile.matches) {
    gsap.fromTo(cta, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: 0.15, ease: 'power3.out', clearProps: 'opacity,transform' });
  }
})();

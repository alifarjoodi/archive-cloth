const items = window.SAKAW_PRODUCTS || [];
const labels = window.SAKAW_LABELS || {};
const colorSwatches = window.SAKAW_COLOR_SWATCHES || { black: '#131319', white: '#f7f7fa', yellow: '#f9ce45', gray: '#a1a7b0', red: '#db5659' };
const lightColors = new Set(['white', 'yellow', 'gray']);
const $ = (id) => document.getElementById(id);
const number = new Intl.NumberFormat('fa-IR');

let favorites = new Set();
try {
  const saved = JSON.parse(localStorage.getItem('sakaw-favorites') || '[]');
  if (Array.isArray(saved)) favorites = new Set(saved);
} catch { /* Favorites still work for this visit if storage is unavailable. */ }

function icon(name) {
  return `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function saveFavorites() {
  try { localStorage.setItem('sakaw-favorites', JSON.stringify([...favorites])); } catch { /* Storage is optional. */ }
}

let toastTimer;
function showToast(message) {
  const toast = $('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

function relatedCard(item) {
  const saved = favorites.has(item.id);
  return `<article class="product-card">
    <a class="product-link" href="product.html?id=${item.id}" aria-label="مشاهدهٔ ${item.title}">
      <div class="product-media">
        <img src="assets/${item.id}.webp" alt="${item.title}" width="176" height="226" loading="lazy">
        <span class="discount" dir="ltr">${number.format(item.discount)}٪</span>
      </div>
      <div class="product-info">
        <p class="product-category">${labels[item.audience]}</p>
        <h2>${item.title}</h2>
        <div class="product-meta">
          <div class="product-prices"><strong class="now">${number.format(item.price)} <small>تومان</small></strong><del>${number.format(item.original)}</del></div>
          <div class="rating" aria-label="امتیاز ${number.format(Number(item.score))} از ۵، ${number.format(item.reviews)} نظر">${icon('star')}${number.format(Number(item.score))}<span>(${number.format(item.reviews)})</span></div>
        </div>
      </div>
    </a>
    <button class="card-quick-buy" type="button" data-quick-buy="${item.id}" aria-label="خرید سریع ${item.title}">${icon('bag')} <span>انتخاب و خرید</span></button>
    <button class="favorite" type="button" data-item="${item.id}" aria-label="علاقه‌مندی: ${item.title}" aria-pressed="${saved}">${icon('heart')}</button>
  </article>`;
}

const id = new URLSearchParams(location.search).get('id');
const item = items.find((product) => product.id === id);

if (!item) {
  $('not-found').hidden = false;
} else {
  document.title = `${item.title} | SAKAW`;
  $('crumb-title').textContent = item.title;

  const detail = $('product-detail');
  detail.hidden = false;

  const availableColors = Array.isArray(item.colors) && item.colors.length ? item.colors : [item.color];
  let selectedColor = availableColors[0];
  let selectedSize = null;

  const image = $('detail-image');
  image.src = `assets/${item.id}.webp`;
  image.alt = item.title;
  $('detail-discount').textContent = `${number.format(item.discount)}٪`;
  $('detail-category').textContent = `${labels[item.audience]} · ${labels[item.type]}`;
  $('product-title').textContent = item.title;
  $('detail-rating').innerHTML = `${icon('star')}<span>${number.format(Number(item.score))} از ۵</span><span class="rating-count">(${number.format(item.reviews)} نظر)</span>`;
  $('detail-rating').setAttribute('aria-label', `امتیاز ${number.format(Number(item.score))} از ۵، ${number.format(item.reviews)} نظر`);
  $('detail-price').innerHTML = `${number.format(item.price)} <small>تومان</small>`;
  $('detail-original').textContent = number.format(item.original);
  $('detail-savings').textContent = `شما ${number.format(item.original - item.price)} تومان صرفه‌جویی می‌کنید`;
  $('detail-description').textContent = item.description || '';

  const colorButtons = $('color-buttons');
  const renderFeatures = () => {
    $('detail-features').innerHTML = [
      ['دسته‌بندی', labels[item.audience]],
      ['نوع محصول', labels[item.type]],
      ['رنگ انتخاب‌شده', labels[selectedColor] || selectedColor],
      ['رنگ‌های موجود', availableColors.map((color) => labels[color] || color).join('، ')],
      ['سایزهای موجود', item.sizes.join('، ')],
      ['کد محصول', `SAKAW-${item.id.toUpperCase()}`],
    ].map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('');
  };

  const colorLabel = $('detail-color');
  const syncColor = (announce = true) => {
    colorLabel.textContent = labels[selectedColor] || selectedColor;
    colorLabel.hidden = !announce;
    colorButtons.querySelectorAll('.color-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.color === selectedColor));
    });
    renderFeatures();
    // همگام‌سازی با نوار خرید موبایل (قیمت/رنگ/سبد) و نوار رنگ بالای سبد
    window.dispatchEvent(new CustomEvent('sakaw:color-change', {
      detail: {
        color: selectedColor,
        label: labels[selectedColor] || selectedColor,
        swatch: colorSwatches[selectedColor] || '#888',
      },
    }));
  };

  // انتخاب رنگ از نوار رنگ بالای سبد خرید موبایل (آیکون فلش)
  window.addEventListener('sakaw:select-color', (event) => {
    const next = event.detail && event.detail.color;
    if (!next || !availableColors.includes(next)) return;
    if (next === selectedColor) return;
    selectedColor = next;
    syncColor(false);
  });

  colorButtons.innerHTML = availableColors.map((color) => {
    const label = labels[color] || color;
    const tone = lightColors.has(color) ? 'light' : 'dark';
    return `<button type="button" class="color-btn" data-color="${color}" data-tone="${tone}" aria-label="رنگ ${label}" aria-pressed="${color === selectedColor}" title="${label}">
      <span class="color-dot" style="--swatch:${colorSwatches[color] || '#888'}">${icon('check')}</span>
      <span class="color-name">${label}</span>
    </button>`;
  }).join('');

  colorButtons.addEventListener('click', (event) => {
    const button = event.target.closest('.color-btn');
    if (!button) return;
    selectedColor = button.dataset.color;
    syncColor(false);
  });

  const sizeButtons = $('size-buttons');
  const sizeLabel = $('detail-size-label');
  const sizePicker = sizeButtons.closest('.size-picker');
  sizeButtons.innerHTML = item.sizes.map((size) => `<button type="button" class="size-btn" data-size="${size}" aria-pressed="false">${size}</button>`).join('');
  sizeButtons.addEventListener('click', (event) => {
    const button = event.target.closest('.size-btn');
    if (!button) return;
    selectedSize = button.dataset.size;
    sizeLabel.textContent = selectedSize;
    sizePicker?.classList.remove('needs-selection');
    sizeButtons.querySelectorAll('.size-btn').forEach((btn) => btn.setAttribute('aria-pressed', String(btn === button)));
  });

  const favoriteButton = $('detail-favorite');
  const syncFavorite = () => favoriteButton.setAttribute('aria-pressed', String(favorites.has(item.id)));
  syncFavorite();
  favoriteButton.addEventListener('click', () => {
    if (favorites.has(item.id)) favorites.delete(item.id);
    else favorites.add(item.id);
    saveFavorites();
    syncFavorite();
    showToast(favorites.has(item.id) ? 'به علاقه‌مندی‌ها اضافه شد' : 'از علاقه‌مندی‌ها حذف شد');
  });

  $('add-to-cart').addEventListener('click', () => {
    if (!selectedSize) {
      sizePicker?.classList.add('needs-selection');
      showToast('لطفاً ابتدا سایز را انتخاب کنید');
      (sizeButtons.querySelector('.size-btn') || sizeButtons).focus();
      return;
    }
    window.dispatchEvent(new CustomEvent('sakaw:add-to-cart', {
      detail: { id: item.id, size: selectedSize, color: selectedColor },
    }));
  });

  syncColor();

  const related = items.filter((product) => product.id !== item.id && (product.audience === item.audience || product.type === item.type)).slice(0, 3);
  if (related.length) {
    $('related-grid').innerHTML = related.map(relatedCard).join('');
    $('related').hidden = false;
  }

  $('related-grid').addEventListener('click', (event) => {
    const quickBuyBtn = event.target.closest('button[data-quick-buy]');
    if (quickBuyBtn) {
      window.dispatchEvent(new CustomEvent('sakaw:quick-buy', { detail: { id: quickBuyBtn.dataset.quickBuy, trigger: quickBuyBtn } }));
      return;
    }
    const button = event.target.closest('button[data-item]');
    if (!button) return;
    const relatedId = button.dataset.item;
    if (favorites.has(relatedId)) favorites.delete(relatedId);
    else favorites.add(relatedId);
    saveFavorites();
    button.setAttribute('aria-pressed', String(favorites.has(relatedId)));
  });
}

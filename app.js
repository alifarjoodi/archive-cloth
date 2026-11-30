const items = [
  { id: 'smile', title: 'تیشرت زرد طرح اسمایلی', audience: 'women', type: 'tee', color: 'yellow', sizes: ['S', 'M', 'L'], price: 126500, original: 149000, discount: 15, score: '4.6', reviews: 89 },
  { id: 'hoodie', title: 'هودی مشکی کلاه‌دار', audience: 'men', type: 'hoodie', color: 'black', sizes: ['M', 'L', 'XXL'], price: 320000, original: 400000, discount: 20, score: '4.8', reviews: 122 },
  { id: 'basic', title: 'تیشرت سفید بیسیک', audience: 'men', type: 'tee', color: 'white', sizes: ['S', 'M', 'L', 'XXL'], price: 134100, original: 149000, discount: 10, score: '4.9', reviews: 201 },
  { id: 'oversize', title: 'تیشرت ذغالی اورسایز', audience: 'women', type: 'tee', color: 'gray', sizes: ['M', 'L', 'Free'], price: 149000, original: 175000, discount: 15, score: '4.5', reviews: 76 },
  { id: 'graphic', title: 'تیشرت مشکی گرافیکی', audience: 'men', type: 'tee', color: 'black', sizes: ['M', 'L', 'XXL'], price: 178000, original: 237000, discount: 25, score: '4.8', reviews: 112 },
  { id: 'kids', title: 'هودی قرمز بچگانه', audience: 'kids', type: 'hoodie', color: 'red', sizes: ['S', 'M'], price: 210000, original: 280000, discount: 25, score: '4.7', reviews: 53 },
];

const labels = { men: 'مردان', women: 'بانوان', kids: 'کودکان', hoodie: 'هودی و سویشرت', tee: 'تیشرت', yellow: 'زرد', black: 'مشکی', white: 'سفید', gray: 'خاکستری', red: 'قرمز' };
const $ = (id) => document.getElementById(id);
const form = $('filter-form');
const search = $('search');
const filters = $('filters');
const toggle = $('filter-toggle');
const products = $('products');
const sort = $('sort-select');
const desktop = matchMedia('(min-width: 740px)');
const number = new Intl.NumberFormat('fa-IR');
const minRange = $('range-min');
const maxRange = $('range-max');
const minPrice = $('price-min');
const maxPrice = $('price-max');
const lowerBound = Number(minRange.min);
const upperBound = Number(maxRange.max);
const filterFields = ['audience', 'type', 'size', 'color'];
const defaults = () => ({ audience: [], type: [], size: [], color: [], min: lowerBound, max: upperBound });
let active = defaults();
let query = '';
let favoriteMode = false;
let favorites = new Set();

try {
  const saved = JSON.parse(localStorage.getItem('sakaw-favorites') || '[]');
  if (Array.isArray(saved)) favorites = new Set(saved);
} catch { /* Favorites still work for this visit if storage is unavailable. */ }

function showFilters(open) {
  filters.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  $('categories-shortcut').setAttribute('aria-expanded', String(open));
}
showFilters(desktop.matches);
desktop.addEventListener('change', ({ matches }) => showFilters(matches));
toggle.addEventListener('click', () => showFilters(filters.hidden));
$('categories-shortcut').addEventListener('click', () => {
  showFilters(true);
  const categories = filters.querySelector('details');
  categories.open = true;
  categories.querySelector('summary').focus();
});
$('search-shortcut').addEventListener('click', () => search.focus());

function normalize(value) {
  return value.toLowerCase().replaceAll('ي', 'ی').replaceAll('ك', 'ک').replace(/[\s\u200c-]/g, '');
}

function icon(name) {
  return `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function card(item) {
  const saved = favorites.has(item.id);
  return `<article class="product-card">
    <div class="product-media">
      <img src="assets/${item.id}.webp" alt="${item.title}" width="176" height="226">
      <span class="discount" dir="ltr">${number.format(item.discount)}٪</span>
      <button class="favorite" type="button" data-item="${item.id}" aria-label="علاقه‌مندی: ${item.title}" aria-pressed="${saved}">${icon('heart')}</button>
    </div>
    <div class="product-info">
      <p class="product-category">${labels[item.audience]}</p>
      <h2>${item.title}</h2>
      <div class="product-meta">
        <div class="product-prices"><strong class="now">${number.format(item.price)} <small>تومان</small></strong><del>${number.format(item.original)}</del></div>
        <div class="rating" aria-label="امتیاز ${number.format(Number(item.score))} از ۵، ${number.format(item.reviews)} نظر">${icon('star')}${number.format(Number(item.score))}<span>(${number.format(item.reviews)})</span></div>
      </div>
    </div>
  </article>`;
}

function render() {
  const matches = items.filter((item) => {
    const keywords = normalize(`${item.title} ${labels[item.type]} ${labels[item.audience]} ${labels[item.color]} sakaw ساکاو`);
    return (!favoriteMode || favorites.has(item.id)) && query.every((term) => keywords.includes(term)) &&
      (!active.audience.length || active.audience.includes(item.audience)) &&
      (!active.type.length || active.type.includes(item.type)) &&
      (!active.size.length || active.size.some((size) => item.sizes.includes(size))) &&
      (!active.color.length || active.color.includes(item.color)) && item.price >= active.min && item.price <= active.max;
  });
  const comparators = {
    cheapest: (a, b) => a.price - b.price,
    expensive: (a, b) => b.price - a.price,
    popular: (a, b) => b.reviews - a.reviews,
  };
  if (Object.hasOwn(comparators, sort.value)) matches.sort(comparators[sort.value]);
  products.innerHTML = matches.map(card).join('');
  $('result-count').textContent = `${number.format(matches.length)} محصول پیدا شد`;
  $('empty').hidden = matches.length > 0;
}

function setFavoriteMode(enabled) {
  favoriteMode = enabled;
  $('favorites-only').setAttribute('aria-pressed', String(enabled));
}
$('favorites-only').addEventListener('click', () => {
  setFavoriteMode(!favoriteMode);
  render();
});
products.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-item]');
  if (!button) return;
  const id = button.dataset.item;
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  try { localStorage.setItem('sakaw-favorites', JSON.stringify([...favorites])); } catch { /* Storage is optional. */ }
  if (!favoriteMode) button.setAttribute('aria-pressed', String(favorites.has(id)));
  else {
    render();
    (products.querySelector('button') || $('clear-results')).focus();
  }
});

const searchTerms = () => search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
$('search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  query = searchTerms();
  render();
});
search.addEventListener('input', () => {
  if (!search.value && query.length) {
    query = [];
    render();
  }
});

function syncPrice(source) {
  const fromSlider = source === minRange || source === maxRange;
  const read = (input, fallback) => Number.isFinite(input.valueAsNumber) ? Math.max(lowerBound, Math.min(input.valueAsNumber, upperBound)) : fallback;
  let min = read(fromSlider ? minRange : minPrice, lowerBound);
  let max = read(fromSlider ? maxRange : maxPrice, upperBound);
  if (min > max) {
    if (source === maxRange || source === maxPrice) max = min;
    else min = max;
  }
  minPrice.value = minRange.value = min;
  maxPrice.value = maxRange.value = max;
  const track = form.querySelector('.price-track');
  const position = (value) => `${(value - lowerBound) / (upperBound - lowerBound) * 100}%`;
  track.style.setProperty('--min', position(min));
  track.style.setProperty('--max', position(max));
  $('price-summary').textContent = `از ${number.format(min)} تا ${number.format(max)}`;
}
[minRange, maxRange].forEach((input) => input.addEventListener('input', () => syncPrice(input)));
[minPrice, maxPrice].forEach((input) => input.addEventListener('change', () => syncPrice(input)));

const categoryBoxes = form.querySelectorAll('[name="audience"], [name="type"]');
$('all-products').addEventListener('change', () => {
  categoryBoxes.forEach((box) => { box.checked = false; });
  $('all-products').checked = true;
});
categoryBoxes.forEach((box) => box.addEventListener('change', () => {
  $('all-products').checked = ![...categoryBoxes].some((category) => category.checked);
}));

sort.addEventListener('change', () => {
  form.elements.sort.value = sort.value;
  render();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  syncPrice();
  const selections = new FormData(form);
  filterFields.forEach((field) => { active[field] = selections.getAll(field); });
  active.min = Number(minPrice.value);
  active.max = Number(maxPrice.value);
  sort.value = selections.get('sort');
  render();
  if (!desktop.matches) {
    showFilters(false);
    toggle.focus();
  }
});
form.addEventListener('reset', () => {
  active = defaults();
  sort.value = 'newest';
  queueMicrotask(() => {
    syncPrice();
    render();
  });
});
$('clear-results').addEventListener('click', () => {
  search.value = '';
  query = [];
  setFavoriteMode(false);
  form.reset();
  toggle.focus();
});

function setView(list) {
  products.classList.toggle('list', list);
  $('list-view').setAttribute('aria-pressed', String(list));
  $('grid-view').setAttribute('aria-pressed', String(!list));
}
$('list-view').addEventListener('click', () => setView(true));
$('grid-view').addEventListener('click', () => setView(false));

query = searchTerms();
syncPrice();
render();

// اتصال به Bizamiz (Eshobe) CMS — بدون تغییر در ظاهر و رفتار فعلی قالب
(function () {
  const DEFAULT_LOCALE = 'fa';

  function resolveMediaUrl(media, site) {
    if (!media) return '';
    if (typeof media === 'string') return media;
    if (media.url) {
      if (/^https?:\/\//i.test(media.url)) return media.url;
      const origin = (site && site.media && site.media.origin) || '';
      return origin ? origin.replace(/\/+$/, '') + media.url : media.url;
    }
    return '';
  }

  function mapCmsProduct(doc, site) {
    const price = Number(doc.price || 0);
    const original = Number(doc.compareAtPrice || doc.price || 0);
    const discount =
      original > price && original > 0
        ? Math.round(((original - price) / original) * 100)
        : 0;

    const colors = [];
    const sizes = [];
    if (Array.isArray(doc.attributes)) {
      for (const attr of doc.attributes) {
        const key = (attr.key || '').toLowerCase();
        const vals = Array.isArray(attr.values) ? attr.values : [];
        if (key === 'color' || key === 'colors' || key === 'رنگ') {
          vals.forEach((v) => colors.push(typeof v === 'string' ? v : v.value || v.label));
        }
        if (key === 'size' || key === 'sizes' || key === 'سایز') {
          vals.forEach((v) => sizes.push(typeof v === 'string' ? v : v.value || v.label));
        }
      }
    }

    return {
      id: doc.slug || doc.id,
      cmsId: doc.id,
      slug: doc.slug || doc.id,
      productType: doc.productType || 'simple',
      variations: Array.isArray(doc.variations) ? doc.variations : [],
      title: doc.title || '',
      audience: doc.audience || 'men',
      type: doc.categorySlug || 'tee',
      color: colors[0] || 'black',
      colors: colors.length ? colors : ['black'],
      sizes: sizes.length ? sizes : ['M', 'L'],
      price,
      original,
      discount,
      score: doc.rating ? String(doc.rating) : '4.8',
      reviews: Number(doc.reviewCount || 0),
      description: doc.shortDescription || doc.description || '',
      image: resolveMediaUrl(doc.image, site),
    };
  }

  async function fetchJson(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function bootstrap() {
    if (typeof window === 'undefined' || window.location.protocol === 'file:') {
      return { connected: false, site: null, products: window.SAKAW_PRODUCTS || [] };
    }

    try {
      const site = await fetchJson('/api/site');
      const locale = (site && site.defaultLocale) || DEFAULT_LOCALE;
      const res = await fetchJson(
        `/api/products?locale=${encodeURIComponent(locale)}&limit=50&sort=-createdAt&depth=1`
      );
      const docs = Array.isArray(res && res.docs) ? res.docs : [];
      if (docs.length > 0) {
        window.SAKAW_PRODUCTS = docs.map((d) => mapCmsProduct(d, site));
        window.SAKAW_SITE = site;
        window.dispatchEvent(
          new CustomEvent('sakaw:cms-ready', { detail: { site, products: window.SAKAW_PRODUCTS } })
        );
      }
      return { connected: true, site, products: window.SAKAW_PRODUCTS };
    } catch {
      return { connected: false, site: null, products: window.SAKAW_PRODUCTS || [] };
    }
  }

  window.SAKAW_CMS = {
    ready: bootstrap(),
    checkout: function (payload) {
      return fetchJson('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    },
  };
})();

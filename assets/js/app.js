/* ==========================================================================
   Accesorios Tuning — demo
   JavaScript nativo. Sin frameworks, sin dependencias externas.
   Todo el contenido dinámico se construye con DOM API y textContent.
   ========================================================================== */
(function () {
  'use strict';

  var DATA_URL = 'api/catalogo';
  var FALLBACK_URL = 'data/catalog.json';
  var THEME_KEY = 'accesorios-tuning-theme';

  var DEMO_TABS = [
    { id: 'precios', label: 'Precios y fuentes', icon: 'tag' },
    { id: 'imagenes', label: 'Imágenes y créditos', icon: 'image' },
    { id: 'pendientes', label: 'Pendientes', icon: 'alert' },
    { id: 'como-funciona', label: 'Cómo funciona', icon: 'layers' }
  ];

  var NOTE_KINDS = {
    compatibilidad: 'Compatibilidad',
    visual: 'Referencia visual',
    instalacion: 'Instalación',
    precio: 'Precio',
    tentativo: 'Tentativo',
    tecnico: 'Por confirmar'
  };

  var STATUS_TONES = {
    'Por identificar': 'amber',
    'Tentativo': 'amber',
    'Por confirmar': 'amber',
    'Fuera de catálogo': 'neutral',
    'Pausado': 'neutral',
    'Antes de publicar': 'blue'
  };

  var SORT_OPTIONS = [
    { value: 'destacados', label: 'Destacados primero' },
    { value: 'precio-asc', label: 'Menor precio primero' },
    { value: 'precio-desc', label: 'Mayor precio primero' },
    { value: 'nombre-asc', label: 'Nombre (A–Z)' }
  ];

  var catalog = null;
  var productBySlug = {};
  var categoryBySlug = {};
  var categoryById = {};
  var subcategoryById = {};
  var subByCatSlug = {};

  var state = {
    route: null,
    filters: {},
    isFirstRender: true
  };

  /* ---------- Utilidades DOM seguras ---------- */
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function appendChildren(node, children) {
    if (children === null || children === undefined || children === false) {
      return;
    }
    if (Array.isArray(children)) {
      children.forEach(function (child) {
        appendChildren(node, child);
      });
      return;
    }
    if (children instanceof Node) {
      node.appendChild(children);
      return;
    }
    node.appendChild(document.createTextNode(String(children)));
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value === null || value === undefined || value === false) {
          return;
        }
        if (key === 'class') {
          node.className = value;
        } else if (key === 'text') {
          node.textContent = value;
        } else if (key.slice(0, 2) === 'on' && typeof value === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key === 'checked' || key === 'selected' || key === 'disabled' || key === 'hidden') {
          if (value === true) {
            node[key] = true;
          }
        } else {
          node.setAttribute(key, value === true ? '' : String(value));
        }
      });
    }
    appendChildren(node, children);
    return node;
  }

  function icon(name, extraClass) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon' + (extraClass ? ' ' + extraClass : ''));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.appendChild(use);
    return svg;
  }

  function clear(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function formatPrice(value) {
    return '$' + Number(value).toFixed(2);
  }

  function safeColor(value) {
    return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : '#8A94A6';
  }

  function safeExternalUrl(value) {
    if (typeof value !== 'string' || !value) {
      return null;
    }
    try {
      var parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
    } catch (error) {
      return null;
    }
  }

  function normalizeText(value) {
    return String(value === null || value === undefined ? '' : value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function countLabel(count, singular, plural) {
    return count + ' ' + (count === 1 ? singular : plural);
  }

  /* ---------- Carga de datos ---------- */
  function fetchJson(url) {
    return fetch(url, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    }).then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.json();
    });
  }

  function validateCatalog(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.products) || !Array.isArray(data.categories) || !data.meta) {
      throw new Error('Catálogo con formato inválido');
    }
    if (!Array.isArray(data.subcategories)) {
      data.subcategories = [];
    }
    if (!Array.isArray(data.imageCredits)) {
      data.imageCredits = [];
    }
    if (!Array.isArray(data.pending)) {
      data.pending = [];
    }
    if (!Array.isArray(data.layers)) {
      data.layers = [];
    }
    return data;
  }

  function loadCatalog() {
    return fetchJson(DATA_URL)
      .catch(function () {
        return fetchJson(FALLBACK_URL);
      })
      .then(validateCatalog);
  }

  function indexCatalog() {
    productBySlug = {};
    categoryBySlug = {};
    categoryById = {};
    subcategoryById = {};
    subByCatSlug = {};
    catalog.categories.forEach(function (category) {
      categoryBySlug[category.slug] = category;
      categoryById[category.id] = category;
    });
    catalog.subcategories.forEach(function (subcategory) {
      subcategoryById[subcategory.id] = subcategory;
      subByCatSlug[subcategory.categorySlug + '/' + subcategory.slug] = subcategory;
    });
    catalog.products.forEach(function (product) {
      productBySlug[product.slug] = product;
    });
  }

  /* ---------- Router por hash ---------- */
  function resolveRoute() {
    var raw = window.location.hash ? window.location.hash.slice(1) : '';
    if (raw === '' || raw === '/') {
      return { name: 'home' };
    }
    if (raw.charAt(0) !== '/') {
      return { name: 'not-found' };
    }
    var parts;
    try {
      parts = raw.split('/').filter(function (part) {
        return part.length > 0;
      }).map(function (part) {
        return decodeURIComponent(part).toLowerCase();
      });
    } catch (error) {
      return { name: 'not-found' };
    }
    if (parts.length === 0) {
      return { name: 'home' };
    }

    switch (parts[0]) {
      case 'catalogo':
        if (parts.length === 1) {
          return { name: 'catalog' };
        }
        if (parts.length > 3) {
          return { name: 'not-found' };
        }
        var category = categoryBySlug[parts[1]];
        if (!category) {
          return { name: 'not-found' };
        }
        if (parts.length === 2) {
          return { name: 'category', category: category };
        }
        var subcategory = subByCatSlug[category.slug + '/' + parts[2]];
        if (!subcategory) {
          return { name: 'not-found' };
        }
        return { name: 'subcategory', category: category, subcategory: subcategory };

      case 'producto':
        if (parts.length !== 2) {
          return { name: 'not-found' };
        }
        var product = productBySlug[parts[1]];
        return product ? { name: 'product', product: product } : { name: 'not-found' };

      case 'precios-bajos':
        return parts.length === 1 ? { name: 'precios' } : { name: 'not-found' };

      case 'demo':
        if (parts.length === 1) {
          return { name: 'demo', tab: 'precios' };
        }
        if (parts.length === 2 && DEMO_TABS.some(function (tab) { return tab.id === parts[1]; })) {
          return { name: 'demo', tab: parts[1] };
        }
        return { name: 'not-found' };

      default:
        return { name: 'not-found' };
    }
  }

  function applyNavState(route) {
    var active = null;
    if (route.name === 'home') {
      active = 'home';
    } else if (route.name === 'catalog' || route.name === 'category' || route.name === 'subcategory' || route.name === 'product') {
      active = 'catalogo';
    } else if (route.name === 'precios') {
      active = 'precios';
    } else if (route.name === 'demo') {
      active = 'demo';
    }
    var links = document.querySelectorAll('[data-nav]');
    Array.prototype.forEach.call(links, function (link) {
      if (active && link.getAttribute('data-nav') === active) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  /* ---------- Tema claro / oscuro ---------- */
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyThemeUi() {
    var theme = currentTheme();
    var button = document.getElementById('theme-toggle');
    if (button) {
      var label = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    }
    var meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0A0E13' : '#F4F6F9');
    }
  }

  function toggleTheme() {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      /* Sin almacenamiento disponible: el tema solo dura la sesión. */
    }
    applyThemeUi();
  }

  /* ---------- Menú móvil, salto de contenido y diálogo ---------- */
  function setMenu(open) {
    var button = document.getElementById('menu-toggle');
    var nav = document.getElementById('mobile-nav');
    if (!button || !nav) {
      return;
    }
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    nav.hidden = !open;
  }

  function closeDialog() {
    var dialog = document.getElementById('demo-dialog');
    if (!dialog || !dialog.hasAttribute('open')) {
      return;
    }
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function openDialog(product, variantName) {
    var dialog = document.getElementById('demo-dialog');
    if (!dialog) {
      return;
    }
    document.getElementById('dialog-product').textContent = product.name;
    document.getElementById('dialog-variant').textContent = variantName
      ? 'Variante seleccionada: ' + variantName
      : 'Presentación única';
    document.getElementById('dialog-price').textContent = formatPrice(product.price) + ' USD · ' + product.priceNote;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function bindStaticUi() {
    var themeButton = document.getElementById('theme-toggle');
    if (themeButton) {
      themeButton.addEventListener('click', toggleTheme);
    }
    applyThemeUi();

    if (window.matchMedia) {
      var media = window.matchMedia('(prefers-color-scheme: dark)');
      var onSchemeChange = function (event) {
        var stored = null;
        try {
          stored = window.localStorage.getItem(THEME_KEY);
        } catch (error) {
          stored = null;
        }
        if (stored !== 'light' && stored !== 'dark') {
          document.documentElement.setAttribute('data-theme', event.matches ? 'dark' : 'light');
          applyThemeUi();
        }
      };
      if (typeof media.addEventListener === 'function') {
        media.addEventListener('change', onSchemeChange);
      } else if (typeof media.addListener === 'function') {
        media.addListener(onSchemeChange);
      }
    }

    var menuButton = document.getElementById('menu-toggle');
    var mobileNav = document.getElementById('mobile-nav');
    if (menuButton && mobileNav) {
      menuButton.addEventListener('click', function () {
        var isOpen = menuButton.getAttribute('aria-expanded') === 'true';
        setMenu(!isOpen);
      });
      mobileNav.addEventListener('click', function (event) {
        if (event.target.closest('a')) {
          setMenu(false);
        }
      });
      document.addEventListener('click', function (event) {
        var header = document.getElementById('site-header');
        if (menuButton.getAttribute('aria-expanded') === 'true' && header && !header.contains(event.target)) {
          setMenu(false);
        }
      });
    }

    var skip = document.querySelector('[data-skip-link]');
    if (skip) {
      skip.addEventListener('click', function () {
        var main = document.getElementById('contenido');
        if (main) {
          main.focus();
        }
      });
    }

    var dialog = document.getElementById('demo-dialog');
    if (dialog) {
      var closeBtn = document.getElementById('dialog-close');
      var okBtn = document.getElementById('dialog-ok');
      if (closeBtn) {
        closeBtn.addEventListener('click', closeDialog);
      }
      if (okBtn) {
        okBtn.addEventListener('click', closeDialog);
      }
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) {
          closeDialog();
        }
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') {
        return;
      }
      var button = document.getElementById('menu-toggle');
      if (button && button.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        button.focus();
      }
    });
  }

  /* ---------- Componentes compartidos ---------- */
  function breadcrumbs(items) {
    var list = el('ol');
    items.forEach(function (item, index) {
      var isLast = index === items.length - 1;
      var content = item.href && !isLast
        ? el('a', { href: item.href, text: item.label })
        : el('span', { 'aria-current': isLast ? 'page' : null, text: item.label });
      list.appendChild(el('li', null, content));
    });
    return el('nav', { class: 'breadcrumbs', 'aria-label': 'Migas de pan' }, list);
  }

  function backLink(href, label) {
    return el('a', { class: 'back-link', href: href }, [icon('arrow-left'), label]);
  }

  function pageHead(eyebrow, title, lead, stats) {
    var children = [
      el('p', { class: 'eyebrow', text: eyebrow }),
      el('h1', { class: 'page-title', text: title }),
      lead ? el('p', { class: 'page-lead', text: lead }) : null
    ];
    return el('div', { class: 'page-head' }, [
      el('div', { class: 'page-head-main' }, children),
      stats && stats.length ? el('div', { class: 'page-stats' }, stats) : null
    ]);
  }

  function statChip(label, value, useStrong) {
    return el('span', { class: 'stat-chip' }, useStrong
      ? [el('strong', { text: value }), label]
      : [label, el('strong', { text: value })]);
  }

  function statusPill(text, tone, withIcon) {
    return el('span', { class: 'status-pill status-' + (tone || 'neutral') }, [
      withIcon ? icon(withIcon) : null,
      text
    ]);
  }

  function confidencePill(product) {
    if (product.confidence === 'tentativo') {
      return statusPill('Tentativo · por confirmar', 'amber', 'alert');
    }
    return statusPill('Identificado', 'blue', 'check');
  }

  function flagsFor(product, includeLow, includeTentative) {
    var flags = [];
    if (product.confidence === 'tentativo' && includeTentative !== false) {
      flags.push(el('span', { class: 'flag flag-tentative' }, [icon('alert'), 'Por confirmar']));
    }
    if (product.badge === 'Destacado') {
      flags.push(el('span', { class: 'flag flag-featured' }, [icon('tag'), 'Destacado']));
    } else if (includeLow && product.badge) {
      flags.push(el('span', { class: 'flag flag-low' }, [icon('tag'), product.badge]));
    }
    return flags;
  }

  function categoryPill(product) {
    return el('span', { class: 'pill accent-' + product.categoryAccent, text: product.categoryName });
  }

  function productCard(product, options) {
    var settings = options || {};
    var href = '#/producto/' + encodeURIComponent(product.slug);
    return el('article', { class: 'p-card' }, [
      el('div', { class: 'p-card-media' }, [
        el('div', { class: 'p-card-flags' }, flagsFor(product, true, true)),
        el('img', {
          src: product.image,
          alt: product.imageAlt,
          loading: settings.eager ? 'eager' : 'lazy',
          decoding: 'async'
        })
      ]),
      el('div', { class: 'p-card-body' }, [
        el('div', { class: 'p-card-meta' }, categoryPill(product)),
        el('h3', { class: 'p-card-title' }, [
          el('a', { href: href, 'aria-label': 'Ver ficha de ' + product.name, text: product.name })
        ]),
        el('p', { class: 'p-card-desc', text: product.short }),
        el('div', { class: 'p-card-foot' }, [
          el('div', { class: 'price-block' }, [
            el('span', { class: 'price', text: formatPrice(product.price) }),
            el('span', { class: 'price-note', text: product.priceNote })
          ]),
          el('span', { class: 'p-card-cta', 'aria-hidden': 'true' }, ['Ver detalle', icon('arrow-right')])
        ])
      ])
    ]);
  }

  function categoryCard(category) {
    return el('a', {
      class: 'cat-card accent-' + category.accent,
      href: '#/catalogo/' + encodeURIComponent(category.slug)
    }, [
      el('div', { class: 'cat-card-top' }, [
        el('span', { class: 'cat-icon' }, icon(category.icon)),
        el('span', { class: 'cat-arrow', 'aria-hidden': 'true' }, icon('arrow-right'))
      ]),
      el('div', { class: 'cat-body' }, [
        el('h3', { class: 'cat-name', text: category.name }),
        el('p', { class: 'cat-tagline', text: category.tagline })
      ]),
      el('div', { class: 'cat-foot' }, [
        el('span', { class: 'cat-foot-label', text: 'Desde' }),
        el('span', { class: 'cat-foot-price', text: formatPrice(category.fromPrice) })
      ])
    ]);
  }

  function searchHaystack(product, category, subcategory) {
    var parts = [
      product.name,
      product.hook,
      product.short,
      product.description,
      product.categoryName,
      product.subcategoryName,
      (category ? category.name + ' ' + category.tagline : ''),
      (subcategory ? subcategory.name + ' ' + subcategory.description : '')
    ];
    (product.variants || []).forEach(function (variant) {
      parts.push(variant.name, variant.note || '');
    });
    (product.includes || []).forEach(function (item) {
      parts.push(item);
    });
    (product.specs || []).forEach(function (spec) {
      parts.push(spec.label, spec.value);
    });
    return normalizeText(parts.join(' '));
  }

  function matchesQuery(product, query) {
    var tokens = normalizeText(query).split(/\s+/).filter(function (token) {
      return token.length > 0;
    });
    if (tokens.length === 0) {
      return true;
    }
    var haystack = searchHaystack(product, categoryById[product.category], subcategoryById[product.subcategory]);
    return tokens.every(function (token) {
      return haystack.indexOf(token) !== -1;
    });
  }

  function sortProducts(list, sort) {
    var copy = list.slice();
    var byName = function (a, b) {
      return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    };
    if (sort === 'precio-asc') {
      copy.sort(function (a, b) { return a.priceCents - b.priceCents || byName(a, b); });
    } else if (sort === 'precio-desc') {
      copy.sort(function (a, b) { return b.priceCents - a.priceCents || byName(a, b); });
    } else if (sort === 'nombre-asc') {
      copy.sort(byName);
    } else {
      copy.sort(function (a, b) { return Number(b.featured) - Number(a.featured); });
    }
    return copy;
  }

  /* ---------- Vista: Inicio ---------- */
  function renderHome() {
    var meta = catalog.meta;
    var products = catalog.products;
    var minPrice = products.reduce(function (min, product) {
      return Math.min(min, product.price);
    }, Infinity);
    if (!isFinite(minPrice)) {
      minPrice = 0;
    }

    var featured = products.filter(function (product) {
      return product.featured;
    });
    if (featured.length < 3) {
      products.forEach(function (product) {
        if (featured.length < 3 && featured.indexOf(product) === -1) {
          featured.push(product);
        }
      });
    }
    featured = featured.slice(0, 3);

    var heroProduct = products.filter(function (product) {
      return product.slug === 'rotor-de-lujo-tapa-magneto';
    })[0] || featured[0] || null;

    var heroVisual = heroProduct ? el('div', { class: 'hero-visual' }, [
      el('div', { class: 'hero-frame' }, [
        el('img', {
          src: heroProduct.image,
          alt: heroProduct.imageAlt,
          fetchpriority: 'high',
          decoding: 'async'
        }),
        el('span', { class: 'hero-chip', text: 'Tapa de magneto' }),
        el('a', { class: 'hero-tag', href: '#/producto/' + encodeURIComponent(heroProduct.slug) }, [
          el('span', { class: 'pulse', 'aria-hidden': 'true' }),
          heroProduct.name + ' · ' + formatPrice(heroProduct.price)
        ])
      ])
    ]) : null;

    var hero = el('section', { class: 'hero', 'aria-labelledby': 'hero-title' }, [
      el('div', { class: 'hero-grid' }, [
        el('div', { class: 'hero-copy' }, [
          el('p', { class: 'hero-eyebrow', text: 'Accesorios para moto y auto · El Salvador' }),
          el('h1', { class: 'hero-title', id: 'hero-title', text: meta.tagline || 'Tu máquina, con más actitud.' }),
          el('p', { class: 'hero-lead', text: 'Piezas con diseño para destacar sin complicarte. Selección demo con precios bajos de referencia en El Salvador.' }),
          el('div', { class: 'hero-actions' }, [
            el('a', { class: 'btn btn-primary', href: '#/catalogo', text: 'Ver el catálogo' }),
            el('a', { class: 'hero-link', href: '#/precios-bajos' }, ['Ver precios bajos', icon('arrow-right')])
          ]),
          el('div', { class: 'hero-meta' }, [
            el('span', { text: countLabel(products.length, 'pieza en demo', 'piezas en demo') }),
            el('span', { class: 'dot', 'aria-hidden': 'true', text: '·' }),
            el('span', { text: 'Desde ' + formatPrice(minPrice) }),
            el('span', { class: 'dot', 'aria-hidden': 'true', text: '·' }),
            el('span', { text: 'Modo claro y oscuro' })
          ])
        ]),
        heroVisual
      ])
    ]);

    var categoriesSection = el('section', { 'aria-labelledby': 'cats-title' }, [
      el('div', { class: 'section-head' }, [
        el('h2', { class: 'section-title', id: 'cats-title', text: 'Explora por categoría' }),
        el('a', { class: 'section-link', href: '#/catalogo' }, ['Ver todo el catálogo', icon('arrow-right')])
      ]),
      el('div', { class: 'cat-grid' }, catalog.categories.map(categoryCard))
    ]);

    var featuredSection = featured.length ? el('section', { 'aria-labelledby': 'featured-title' }, [
      el('div', { class: 'section-head' }, [
        el('h2', { class: 'section-title', id: 'featured-title', text: 'Destacados de la semana' }),
        el('a', { class: 'section-link', href: '#/precios-bajos' }, ['Ver precios bajos', icon('arrow-right')])
      ]),
      el('div', { class: 'product-grid' }, featured.map(function (product) {
        return productCard(product, { eager: true });
      }))
    ]) : null;

    var demoBand = el('section', { class: 'demo-band', 'aria-label': 'Aviso de demostración' }, [
      el('div', { class: 'demo-band-copy' }, [
        icon('info'),
        el('span', { text: 'Demo interactiva · Precios de referencia, sin ventas ni envíos reales.' })
      ]),
      el('a', { class: 'section-link', href: '#/demo' }, ['Conocer la demo', icon('arrow-right')])
    ]);

    return {
      node: el('div', { class: 'view home' }, [hero, categoriesSection, featuredSection, demoBand]),
      title: 'Inicio'
    };
  }

  /* ---------- Vista: Catálogo por capas ---------- */
  function filtersKey(category) {
    return category ? 'cat:' + category.slug : 'all';
  }

  function getFilters(key) {
    if (!state.filters[key]) {
      state.filters[key] = { q: '', sort: 'destacados' };
    }
    return state.filters[key];
  }

  function scopeForRoute(route) {
    if (route.name === 'subcategory' && route.subcategory) {
      return catalog.products.filter(function (product) {
        return product.subcategory === route.subcategory.id;
      });
    }
    if (route.name === 'category' && route.category) {
      return catalog.products.filter(function (product) {
        return product.category === route.category.id;
      });
    }
    return catalog.products.slice();
  }

  function emptyCatalogState(route, query) {
    var scopeName = route.subcategory ? route.subcategory.name : route.category ? route.category.name : 'el catálogo';
    var message = query
      ? 'No encontramos piezas que coincidan con “' + query + '” en ' + scopeName + '. Prueba con otra palabra, un casquillo (T10, 1156, 1157) o limpia el filtro.'
      : 'Todavía no hay piezas publicadas en ' + scopeName + '.';
    var actions = [];
    if (query) {
      actions.push(el('button', {
        class: 'btn btn-outline',
        type: 'button',
        onClick: function () {
          var filters = getFilters(filtersKey(route.category || null));
          filters.q = '';
          var input = document.getElementById('catalog-search');
          if (input) {
            input.value = '';
            input.focus();
          }
          var clearButton = document.getElementById('catalog-clear');
          if (clearButton) {
            clearButton.hidden = true;
          }
          updateCatalogResults();
        }
      }, ['Limpiar búsqueda']));
    }
    if (route.category) {
      actions.push(el('a', { class: 'btn btn-primary', href: '#/catalogo', text: 'Ver todo el catálogo' }));
    }
    return el('div', { class: 'state-panel' }, [
      el('span', { class: 'state-icon' }, icon('search')),
      el('h2', { class: 'state-title', text: 'Sin resultados en esta búsqueda' }),
      el('p', { class: 'state-text', text: message }),
      actions.length ? el('div', { class: 'state-actions' }, actions) : null
    ]);
  }

  function updateCatalogResults() {
    var route = state.route;
    if (!route) {
      return;
    }
    var host = document.getElementById('catalog-results');
    if (!host) {
      return;
    }
    var filters = getFilters(filtersKey(route.category || null));
    var scope = scopeForRoute(route);
    var matched = scope.filter(function (product) {
      return matchesQuery(product, filters.q);
    });
    var sorted = sortProducts(matched, filters.sort);

    clear(host);
    if (sorted.length === 0) {
      host.appendChild(emptyCatalogState(route, filters.q.trim()));
    } else {
      host.appendChild(el('div', { class: 'product-grid' }, sorted.map(function (product) {
        return productCard(product);
      })));
    }

    var countEl = document.getElementById('catalog-count');
    if (countEl) {
      clear(countEl);
      var query = filters.q.trim();
      countEl.appendChild(document.createTextNode('Mostrando '));
      countEl.appendChild(el('strong', { text: String(sorted.length) }));
      countEl.appendChild(document.createTextNode(' de ' + scope.length + ' ' + (scope.length === 1 ? 'pieza' : 'piezas') + (query ? ' para “' + query + '”' : '')));
    }
  }

  function sideLink(href, label, count, active) {
    return el('a', {
      class: 'side-link',
      href: href,
      'aria-current': active ? 'page' : null
    }, [
      el('span', { text: label }),
      el('span', { class: 'side-count', text: String(count) })
    ]);
  }

  function buildSidebar(activeSlug) {
    var links = [sideLink('#/catalogo', 'Todo el catálogo', catalog.products.length, activeSlug === null)];
    catalog.categories.forEach(function (category) {
      links.push(sideLink('#/catalogo/' + encodeURIComponent(category.slug), category.name, category.productCount, activeSlug === category.slug));
    });
    return el('aside', { class: 'catalog-sidebar', 'aria-label': 'Categorías del catálogo' }, [
      el('div', { class: 'side-card' }, [
        el('p', { class: 'side-title', text: 'Categorías' }),
        el('nav', { class: 'side-nav', 'aria-label': 'Filtrar por categoría' }, links),
        el('div', { class: 'side-foot' }, [
          el('a', { href: '#/precios-bajos' }, [icon('tag'), 'Ver precios bajos']),
          el('a', { href: '#/demo' }, [icon('info'), 'La demo y sus fuentes'])
        ])
      ])
    ]);
  }

  function buildMobileCatNav(activeSlug) {
    var chips = [el('a', {
      class: 'chip',
      href: '#/catalogo',
      'aria-current': activeSlug === null ? 'page' : null
    }, ['Todo el catálogo', el('span', { class: 'chip-count', text: String(catalog.products.length) })])];
    catalog.categories.forEach(function (category) {
      chips.push(el('a', {
        class: 'chip',
        href: '#/catalogo/' + encodeURIComponent(category.slug),
        'aria-current': activeSlug === category.slug ? 'page' : null
      }, [category.name, el('span', { class: 'chip-count', text: String(category.productCount) })]));
    });
    return el('div', { class: 'mobile-cat-nav' }, [
      el('span', { class: 'nav-label', text: 'Categorías' }),
      el('div', { class: 'chip-row' }, chips)
    ]);
  }

  function buildSubcatGroup(category, subcategory) {
    var base = '#/catalogo/' + encodeURIComponent(category.slug);
    var chips = [el('a', {
      class: 'chip',
      href: base,
      'aria-current': subcategory ? null : 'page'
    }, ['Todas', el('span', { class: 'chip-count', text: String(category.productCount) })])];
    catalog.subcategories.filter(function (item) {
      return item.categoryId === category.id;
    }).forEach(function (item) {
      chips.push(el('a', {
        class: 'chip',
        href: base + '/' + encodeURIComponent(item.slug),
        'aria-current': subcategory && subcategory.id === item.id ? 'page' : null
      }, [item.name, el('span', { class: 'chip-count', text: String(item.productCount) })]));
    });
    return el('div', { class: 'subcat-group' }, [
      el('span', { class: 'nav-label', text: 'Subcategorías de ' + category.name }),
      el('div', { class: 'chip-row' }, chips)
    ]);
  }

  function renderCatalogView(route) {
    var category = route.category || null;
    var subcategory = route.subcategory || null;
    var filters = getFilters(filtersKey(category));
    var scope = scopeForRoute(route);
    var minScope = scope.reduce(function (min, product) {
      return Math.min(min, product.price);
    }, Infinity);
    if (!isFinite(minScope)) {
      minScope = 0;
    }

    var title;
    var eyebrow;
    var lead;
    var crumbs;
    var backHref;
    var backLabel;
    var stats;

    if (route.name === 'catalog') {
      title = 'Catálogo completo';
      eyebrow = 'Catálogo demo';
      lead = 'Todas las piezas de la demo, organizadas por área y subcategoría. Busca por nombre, casquillo o uso, y ordena la selección a tu manera.';
      crumbs = [{ label: 'Inicio', href: '#/' }, { label: 'Catálogo' }];
      backHref = '#/';
      backLabel = 'Volver al inicio';
      stats = [
        statChip('piezas demo', String(scope.length), true),
        statChip('categorías', String(catalog.categories.length), true),
        statChip('', 'Desde ' + formatPrice(minScope), true)
      ];
    } else if (route.name === 'category') {
      title = category.name;
      eyebrow = 'Categoría';
      lead = category.description;
      crumbs = [{ label: 'Inicio', href: '#/' }, { label: 'Catálogo', href: '#/catalogo' }, { label: category.name }];
      backHref = '#/catalogo';
      backLabel = 'Volver al catálogo';
      var subCount = catalog.subcategories.filter(function (item) {
        return item.categoryId === category.id;
      }).length;
      stats = [
        statChip('piezas en la demo', String(scope.length), true),
        statChip('subcategorías', String(subCount), true),
        statChip('', 'Desde ' + formatPrice(minScope), true)
      ];
    } else {
      title = subcategory.name;
      eyebrow = category.name;
      lead = subcategory.description;
      crumbs = [
        { label: 'Inicio', href: '#/' },
        { label: 'Catálogo', href: '#/catalogo' },
        { label: category.name, href: '#/catalogo/' + encodeURIComponent(category.slug) },
        { label: subcategory.name }
      ];
      backHref = '#/catalogo/' + encodeURIComponent(category.slug);
      backLabel = 'Volver a ' + category.name;
      stats = [
        statChip('piezas en la demo', String(scope.length), true),
        statChip('', 'Desde ' + formatPrice(minScope), true)
      ];
    }

    var searchInput = el('input', {
      class: 'search-input',
      id: 'catalog-search',
      type: 'search',
      placeholder: 'Buscar por pieza, casquillo o uso…',
      autocomplete: 'off',
      spellcheck: 'false',
      value: filters.q
    });
    var clearButton = el('button', {
      class: 'search-clear',
      id: 'catalog-clear',
      type: 'button',
      'aria-label': 'Limpiar búsqueda',
      hidden: filters.q === ''
    }, icon('close'));

    function applySearch() {
      filters.q = searchInput.value;
      clearButton.hidden = searchInput.value === '';
      updateCatalogResults();
    }
    searchInput.addEventListener('input', applySearch);
    searchInput.addEventListener('search', applySearch);
    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && searchInput.value) {
        event.preventDefault();
        searchInput.value = '';
        applySearch();
      }
    });
    clearButton.addEventListener('click', function () {
      searchInput.value = '';
      applySearch();
      searchInput.focus();
    });

    var sortSelect = el('select', { class: 'select-input', id: 'catalog-sort' }, SORT_OPTIONS.map(function (option) {
      return el('option', {
        value: option.value,
        selected: option.value === filters.sort,
        text: option.label
      });
    }));
    sortSelect.addEventListener('change', function () {
      filters.sort = sortSelect.value;
      updateCatalogResults();
    });

    var searchField = el('div', { class: 'search-field' }, [
      el('label', { class: 'field-label', for: 'catalog-search', text: 'Buscar en el catálogo' }),
      el('div', { class: 'input-wrap' }, [icon('search'), searchInput, clearButton])
    ]);
    var sortField = el('div', { class: 'select-field' }, [
      el('label', { class: 'field-label', for: 'catalog-sort', text: 'Ordenar por' }),
      sortSelect
    ]);

    var filterCard = el('section', { class: 'filter-card', 'aria-label': 'Filtros y orden del catálogo' }, [
      category ? buildSubcatGroup(category, subcategory) : null,
      el('div', { class: 'toolbar' }, [searchField, sortField])
    ]);

    var resultsBar = el('div', { class: 'results-bar' }, [
      el('p', { class: 'results-count', id: 'catalog-count', 'aria-live': 'polite', 'aria-atomic': 'true' }),
      el('span', { class: 'scope-note', text: 'Precios demo en USD · sin stock ni ventas reales' })
    ]);

    var activeSlug = category ? category.slug : null;
    var view = el('div', { class: 'view' }, [
      el('div', { class: 'view-top' }, [
        breadcrumbs(crumbs),
        backLink(backHref, backLabel),
        pageHead(eyebrow, title, lead, stats)
      ]),
      el('div', { class: 'catalog-layout' }, [
        buildSidebar(activeSlug),
        el('div', { class: 'catalog-main' }, [
          buildMobileCatNav(activeSlug),
          filterCard,
          resultsBar,
          el('div', { id: 'catalog-results' })
        ])
      ])
    ]);

    return { node: view, title: title, afterMount: updateCatalogResults };
  }

  /* ---------- Vista: Precios bajos ---------- */
  function renderPrecios() {
    var items = catalog.products.filter(function (product) {
      return product.lowPrice;
    }).sort(function (a, b) {
      return a.priceCents - b.priceCents || a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    });
    var minPrice = items.length ? items[0].price : 0;
    var maxPrice = items.length ? items[items.length - 1].price : 0;

    var rows = items.map(function (product, index) {
      return el('li', { class: 'deal-row' }, [
        el('span', { class: 'deal-rank', 'aria-hidden': 'true', text: String(index + 1).padStart(2, '0') }),
        el('div', { class: 'deal-media' }, [
          el('img', {
            src: product.image,
            alt: product.imageAlt,
            loading: index < 2 ? 'eager' : 'lazy',
            decoding: 'async'
          })
        ]),
        el('div', { class: 'deal-body' }, [
          el('div', { class: 'deal-title-row' }, [
            categoryPill(product),
            product.confidence === 'tentativo' ? statusPill('Por confirmar', 'amber', 'alert') : null
          ]),
          el('h2', { class: 'deal-title' }, [
            el('a', {
              href: '#/producto/' + encodeURIComponent(product.slug),
              'aria-label': 'Ver ficha de ' + product.name,
              text: product.name
            })
          ]),
          el('p', { class: 'deal-desc', text: product.short })
        ]),
        el('div', { class: 'deal-price' }, [
          el('div', { class: 'price-block' }, [
            el('span', { class: 'price', text: formatPrice(product.price) }),
            el('span', { class: 'price-note', text: product.priceNote })
          ]),
          el('span', { class: 'deal-cta', 'aria-hidden': 'true' }, ['Ver detalle', icon('arrow-right')])
        ])
      ]);
    });

    var view = el('div', { class: 'view' }, [
      el('div', { class: 'view-top' }, [
        breadcrumbs([{ label: 'Inicio', href: '#/' }, { label: 'Precios bajos' }]),
        backLink('#/', 'Volver al inicio'),
        pageHead(
          'Selección demo',
          'Precios bajos',
          'Las opciones económicas de la demo, ordenadas de menor a mayor precio. Sin descuentos, precios tachados ni urgencia artificial: solo referencias demo en USD para comparar con calma.',
          [
            statChip('opciones económicas', String(items.length), true),
            statChip('', 'Desde ' + formatPrice(minPrice), true),
            statChip('', 'Hasta ' + formatPrice(maxPrice), true)
          ]
        )
      ]),
      el('ol', { class: 'deal-list', 'aria-label': 'Opciones económicas ordenadas de menor a mayor precio' }, rows),
      el('div', { class: 'demo-band' }, [
        el('div', { class: 'demo-band-copy' }, [
          icon('info'),
          el('span', { text: 'La selección «Precios bajos» es editorial y demo: reúne las piezas marcadas como opción económica. No implica ofertas, stock ni disponibilidad real.' })
        ]),
        el('a', { class: 'section-link', href: '#/demo/precios' }, ['Ver fuentes de precios', icon('arrow-right')])
      ])
    ]);

    return { node: view, title: 'Precios bajos' };
  }

  /* ---------- Vista: Detalle de producto ---------- */
  function infoCard(iconName, title, children) {
    return el('section', { class: 'info-card' }, [
      el('div', { class: 'info-head' }, [
        el('span', { class: 'info-icon' }, icon(iconName)),
        el('h2', { class: 'info-title', text: title })
      ])
    ].concat(children));
  }

  function relatedFor(product, limit) {
    var others = catalog.products.filter(function (item) {
      return item.id !== product.id;
    });
    var sameSub = others.filter(function (item) {
      return item.subcategory === product.subcategory;
    });
    var sameCat = others.filter(function (item) {
      return item.category === product.category && item.subcategory !== product.subcategory;
    });
    var rest = others.filter(function (item) {
      return item.category !== product.category;
    });
    var featuredRest = rest.filter(function (item) { return item.featured; });
    var plainRest = rest.filter(function (item) { return !item.featured; });
    return sameSub.concat(sameCat, featuredRest, plainRest).slice(0, limit);
  }

  function renderProduct(route) {
    var product = route.product;
    var category = categoryById[product.category];
    var subcategory = subcategoryById[product.subcategory];
    var catHref = '#/catalogo/' + encodeURIComponent(category.slug);
    var subHref = catHref + '/' + encodeURIComponent(subcategory.slug);
    var variants = product.variants || [];
    var selection = { variant: variants.length ? variants[0] : null };

    var crumbs = [
      { label: 'Inicio', href: '#/' },
      { label: 'Catálogo', href: '#/catalogo' },
      { label: category.name, href: catHref },
      { label: subcategory.name, href: subHref },
      { label: product.name }
    ];

    /* Galería */
    var images = [{
      image: product.image,
      alt: product.imageAlt,
      credit: product.imageCredit
    }].concat(product.gallery || []);
    var activeImage = 0;
    var mainImage = el('img', {
      src: images[0].image,
      alt: images[0].alt,
      decoding: 'async',
      fetchpriority: 'high'
    });
    var creditText = el('span', { text: 'Imagen: ' + images[0].credit });
    var thumbsRow = null;

    if (images.length > 1) {
      var thumbButtons = images.map(function (image, index) {
        var button = el('button', {
          class: 'gallery-thumb',
          type: 'button',
          'aria-label': 'Ver imagen ' + (index + 1) + ' de ' + images.length + ': ' + image.alt,
          'aria-pressed': index === 0 ? 'true' : 'false'
        }, [
          el('img', { src: image.image, alt: '', loading: 'lazy', decoding: 'async' })
        ]);
        button.addEventListener('click', function () {
          activeImage = index;
          mainImage.src = images[index].image;
          mainImage.alt = images[index].alt;
          creditText.textContent = 'Imagen: ' + images[index].credit;
          Array.prototype.forEach.call(thumbsRow.children, function (child, childIndex) {
            child.setAttribute('aria-pressed', childIndex === activeImage ? 'true' : 'false');
          });
        });
        return button;
      });
      thumbsRow = el('div', {
        class: 'gallery-thumbs',
        role: 'group',
        'aria-label': 'Más imágenes de referencia'
      }, thumbButtons);
    }

    var gallery = el('div', { class: 'gallery' }, [
      el('div', { class: 'gallery-main' }, [
        el('div', { class: 'gallery-flag' }, flagsFor(product, false, true)),
        mainImage
      ]),
      thumbsRow,
      el('p', { class: 'gallery-credit' }, [icon('image'), creditText])
    ]);

    /* Variantes */
    var variantFieldset = null;
    if (variants.length > 0) {
      var legendName = el('strong', { text: selection.variant.name });
      var variantNote = el('p', {
        class: 'variant-note',
        text: selection.variant.note || 'Acabado de referencia; la disponibilidad está por confirmar.'
      });
      var variantOptions = variants.map(function (variant, index) {
        var inputId = 'variant-' + index;
        var dot = el('span', { class: 'swatch', 'aria-hidden': 'true' });
        dot.style.setProperty('--sw1', safeColor(variant.swatch));
        if (variant.swatch2) {
          dot.style.setProperty('--sw2', safeColor(variant.swatch2));
        }
        var input = el('input', {
          class: 'variant-radio',
          type: 'radio',
          id: inputId,
          name: 'variant',
          value: variant.name,
          checked: index === 0
        });
        input.addEventListener('change', function () {
          if (!input.checked) {
            return;
          }
          selection.variant = variant;
          legendName.textContent = variant.name;
          variantNote.textContent = variant.note || 'Acabado de referencia; la disponibilidad está por confirmar.';
        });
        return el('div', { class: 'variant-option' }, [
          input,
          el('label', { class: 'variant-chip', for: inputId }, [dot, variant.name])
        ]);
      });
      variantFieldset = el('fieldset', { class: 'variant-fieldset' }, [
        el('legend', { class: 'variant-legend' }, ['Variante / acabado: ', legendName]),
        el('div', { class: 'variant-options' }, variantOptions),
        variantNote
      ]);
    }

    var tentativeAlert = product.confidence === 'tentativo' ? el('div', {
      class: 'alert alert-warning',
      role: 'note'
    }, [
      icon('alert'),
      el('p', null, [
        el('strong', { text: 'Identificación tentativa. ' }),
        product.tentativeReason || 'La pieza y su precio están por confirmar antes de considerarse definitivos.'
      ])
    ]) : null;

    var info = el('div', { class: 'product-info' }, [
      el('div', { class: 'product-meta' }, [
        categoryPill(product),
        product.confidence === 'tentativo' ? statusPill('Tentativo · por confirmar', 'amber', 'alert') : null
      ]),
      el('h1', { class: 'product-title', text: product.name }),
      el('p', { class: 'product-hook', text: product.hook }),
      el('div', { class: 'price-panel' }, [
        el('div', { class: 'price-panel-main' }, [
          el('span', { class: 'price', text: formatPrice(product.price) }),
          el('span', { class: 'price-panel-note', text: product.priceNote + ' · Moneda: USD' })
        ]),
        el('span', { class: 'price-demo-tag' }, [icon('info'), 'Precio demo · no es cotización'])
      ]),
      tentativeAlert,
      variantFieldset,
      el('div', { class: 'product-cta' }, [
        el('button', {
          class: 'btn btn-primary',
          type: 'button',
          id: 'availability-btn',
          onClick: function () {
            openDialog(product, selection.variant ? selection.variant.name : null);
          }
        }, [icon('info'), 'Consultar disponibilidad (demo)']),
        el('p', { class: 'product-cta-note' }, [
          icon('shield'),
          'Sin compra real: esta demo no tiene pagos, envíos, stock ni canales de contacto activos.'
        ])
      ])
    ]);

    /* Bloques informativos */
    var descriptionCard = infoCard('info', 'Descripción', [
      el('p', { class: 'info-text', text: product.description })
    ]);

    var includesCard = infoCard('check', 'Qué incluye', [
      el('ul', { class: 'check-list' }, (product.includes || []).map(function (item) {
        return el('li', null, [icon('check'), item]);
      }))
    ]);

    var specsCard = infoCard('wrench', 'Ficha técnica', [
      el('dl', { class: 'spec-list' }, (product.specs || []).map(function (spec) {
        return el('div', { class: 'spec-row' }, [
          el('dt', { text: spec.label }),
          el('dd', { text: spec.value })
        ]);
      }))
    ]);

    var notesCard = infoCard('shield', 'Notas y compatibilidad', [
      el('ul', { class: 'note-list' }, (product.notes || []).map(function (note) {
        return el('li', { class: 'note-item', 'data-kind': note.kind }, [
          el('span', { class: 'note-kind', text: NOTE_KINDS[note.kind] || 'Nota' }),
          el('p', { class: 'note-text', text: note.text })
        ]);
      }))
    ]);

    /* Fuentes */
    var sources = product.sources || [];
    var sourceItems = sources.map(function (source) {
      var url = safeExternalUrl(source.url);
      return el('li', { class: 'source-item' }, [
        el('div', { class: 'source-head' }, [
          el('span', { class: 'source-label', text: source.label }),
          url ? el('a', {
            class: 'source-link',
            href: url,
            target: '_blank',
            rel: 'noopener noreferrer',
            'aria-label': 'Ver fuente: ' + source.label + ' (se abre en una pestaña nueva)'
          }, ['Ver fuente', icon('external')]) : el('span', { class: 'source-none', text: 'Sin enlace público de verificación' })
        ]),
        el('p', { class: 'source-benchmark', text: source.benchmark })
      ]);
    });

    var sourcesSection = el('section', { class: 'sources-card', 'aria-labelledby': 'sources-title' }, [
      el('div', { class: 'info-head' }, [
        el('span', { class: 'info-icon' }, icon('link')),
        el('h2', { class: 'info-title', id: 'sources-title', text: 'Fuentes y referencia de precio' })
      ]),
      el('p', {
        class: 'info-text',
        text: 'Estas son las referencias usadas para fijar el precio demo de esta pieza. Los enlaces llevan a páginas de terceros y pueden cambiar con el tiempo.'
      }),
      sources.length
        ? el('ul', { class: 'source-list' }, sourceItems)
        : el('p', { class: 'info-text', text: 'Sin fuentes registradas para esta pieza.' }),
      el('p', { class: 'disclaimer' }, [
        icon('info'),
        'Precio demo en USD, no cotización. No incluye instalación, envío ni impuestos y no representa stock real.'
      ])
    ]);

    /* Relacionados */
    var related = relatedFor(product, 3);
    var relatedSection = related.length ? el('section', { class: 'related', 'aria-labelledby': 'related-title' }, [
      el('div', { class: 'section-head' }, [
        el('h2', { class: 'section-title', id: 'related-title', text: 'También te puede interesar' }),
        el('a', { class: 'section-link', href: catHref }, ['Ver ' + category.name, icon('arrow-right')])
      ]),
      el('div', { class: 'product-grid' }, related.map(function (item) {
        return productCard(item);
      }))
    ]) : null;

    var view = el('div', { class: 'view product-view' }, [
      el('div', { class: 'view-top' }, [
        breadcrumbs(crumbs),
        backLink(subHref, 'Volver a ' + subcategory.name)
      ]),
      el('div', { class: 'product-hero' }, [gallery, info]),
      el('div', { class: 'product-sections' }, [descriptionCard, includesCard, specsCard, notesCard]),
      sourcesSection,
      relatedSection
    ]);

    return { node: view, title: product.name };
  }

  /* ---------- Vista: La demo (pestañas) ---------- */
  function statCard(value, label) {
    return el('div', { class: 'stat-card' }, [
      el('span', { class: 'stat-value', text: value }),
      el('span', { class: 'stat-label', text: label })
    ]);
  }

  function ruleItem(content) {
    return el('li', null, [icon('check'), content]);
  }

  function isAiReference(credit) {
    return /generada para esta demo en Stitch/i.test(credit.kind || '') || /generada para esta demo/i.test(credit.source || '');
  }

  function demoTabCounts() {
    return {
      precios: catalog.products.length,
      imagenes: catalog.imageCredits.length,
      pendientes: catalog.pending.length
    };
  }

  function demoTabsNav(activeTab) {
    var counts = demoTabCounts();
    return el('nav', { class: 'tabs', 'aria-label': 'Secciones de La demo' }, DEMO_TABS.map(function (tab) {
      var count = counts[tab.id];
      return el('a', {
        class: 'tab-link',
        href: '#/demo/' + tab.id,
        'aria-current': tab.id === activeTab ? 'page' : null,
        'aria-label': tab.label + (count ? ' (' + count + ')' : '')
      }, [
        icon(tab.icon),
        tab.label,
        count ? el('span', { class: 'tab-count', 'aria-hidden': 'true', text: String(count) }) : null
      ]);
    }));
  }

  function demoPreciosPanel() {
    var meta = catalog.meta;
    var totalSources = 0;
    catalog.products.forEach(function (product) {
      totalSources += (product.sources || []).length;
    });
    var lowCount = catalog.products.filter(function (product) {
      return product.lowPrice;
    }).length;

    var stats = el('div', { class: 'stat-grid' }, [
      statCard(String(catalog.products.length), 'piezas en la demo'),
      statCard(String(totalSources), 'fuentes y referencias de precio'),
      statCard(String(catalog.categories.length), 'categorías · ' + catalog.subcategories.length + ' subcategorías'),
      statCard(String(lowCount), 'opciones económicas marcadas')
    ]);

    var method = el('section', { class: 'method-card' }, [
      el('h2', { class: 'block-title' }, [icon('info'), 'Cómo se fijaron los precios demo']),
      el('p', {
        class: 'block-text',
        text: meta.priceMethod || 'Los precios son referencias demo en USD; no son cotizaciones ni ofertas vigentes.'
      }),
      el('ul', { class: 'rule-list' }, [
        ruleItem('Los montos están en USD y son referencias demo: no son cotizaciones ni ofertas vigentes.'),
        ruleItem('Cuando existe una referencia local verificada se toma como punto de partida; si no, la pieza se marca como tentativa y se explica el contexto usado.'),
        ruleItem('Sin descuentos, precios tachados ni escasez artificial: cada pieza tiene un solo precio demo.'),
        ruleItem('Las referencias pueden ser publicaciones locales de El Salvador o fuentes regionales e internacionales usadas solo como contexto.')
      ])
    ]);

    var benchmarkCards = catalog.products.map(function (product) {
      var sources = product.sources || [];
      var sourcesList = sources.length ? el('ul', { class: 'benchmark-sources' }, sources.map(function (source) {
        var url = safeExternalUrl(source.url);
        return el('li', { class: 'benchmark-source' }, [
          el('div', { class: 'benchmark-source-label' }, [
            el('span', { text: source.label }),
            url ? el('a', {
              class: 'source-link',
              href: url,
              target: '_blank',
              rel: 'noopener noreferrer',
              'aria-label': 'Ver fuente de ' + product.name + ': ' + source.label + ' (se abre en una pestaña nueva)'
            }, ['Ver fuente', icon('external')]) : el('span', { class: 'source-none', text: 'Sin enlace público de verificación' })
          ]),
          el('p', { class: 'benchmark-source-text', text: source.benchmark })
        ]);
      })) : el('p', { class: 'benchmark-source-empty', text: 'Sin fuentes registradas.' });

      return el('article', { class: 'benchmark-card' }, [
        el('div', { class: 'benchmark-head' }, [
          el('div', { class: 'benchmark-name-wrap' }, [
            el('h3', { class: 'benchmark-name' }, [
              el('a', { href: '#/producto/' + encodeURIComponent(product.slug), text: product.name })
            ]),
            confidencePill(product)
          ]),
          el('span', { class: 'benchmark-price' }, [
            formatPrice(product.price),
            el('small', { text: product.priceNote })
          ])
        ]),
        sourcesList
      ]);
    });

    return el('div', { class: 'demo-panel' }, [
      stats,
      method,
      el('h2', { class: 'block-subtitle', text: 'Pieza por pieza: precio demo y fuentes' }),
      el('div', { class: 'benchmark-list' }, benchmarkCards),
      el('p', { class: 'disclaimer' }, [
        icon('info'),
        'Las fuentes enlazan a páginas de terceros que pueden cambiar o dejar de estar disponibles. Los precios de esta demo no constituyen una oferta comercial.'
      ])
    ]);
  }

  function demoImagenesPanel() {
    var aiCount = catalog.imageCredits.filter(isAiReference).length;
    var cards = catalog.imageCredits.map(function (credit) {
      var url = safeExternalUrl(credit.url);
      return el('article', { class: 'credit-card' }, [
        el('div', { class: 'credit-thumb' }, [
          el('img', { src: credit.file, alt: '', loading: 'lazy', decoding: 'async' })
        ]),
        el('div', { class: 'credit-info' }, [
          el('p', { class: 'credit-use', text: credit.use }),
          el('p', { class: 'credit-kind', text: credit.kind }),
          el('p', { class: 'credit-source' }, [
            'Fuente: ',
            credit.source,
            url ? [
              ' · ',
              el('a', {
                href: url,
                target: '_blank',
                rel: 'noopener noreferrer',
                'aria-label': 'Abrir fuente original de ' + credit.use + ' (se abre en una pestaña nueva)'
              }, ['Ver original', icon('external')])
            ] : null
          ]),
          el('span', { class: 'credit-file', text: credit.file })
        ])
      ]);
    });

    return el('div', { class: 'demo-panel' }, [
      el('section', { class: 'method-card' }, [
        el('h2', { class: 'block-title' }, [icon('image'), 'Créditos y uso de imágenes']),
        el('p', {
          class: 'block-text',
          text: 'La demo combina referencias visuales generadas para el proyecto en Stitch (IA) con fotos de producto de terceros usadas como referencia. Ninguna imagen corresponde a inventario propio ni sustituye una foto real del producto final: antes de publicar deben reemplazarse por fotografías propias.'
        }),
        el('ul', { class: 'rule-list' }, [
          ruleItem(aiCount + ' recursos son referencias visuales generadas para la demo; el resto son fotos de producto de terceros para referencia.'),
          ruleItem('Las marcas y nombres comerciales de las fotos pertenecen a sus respectivos titulares; aquí solo se usan como referencia visual de demostración.'),
          ruleItem('Los textos alternativos describen la imagen de referencia; el producto físico puede variar en empaque, acabado o accesorios.')
        ])
      ]),
      el('div', { class: 'credit-grid' }, cards),
      el('p', { class: 'disclaimer' }, [
        icon('info'),
        'Créditos registrados en data/seed.json y en la base SQLite de la demo (tabla image_credits).'
      ])
    ]);
  }

  function demoPendientesPanel() {
    var cards = catalog.pending.map(function (item) {
      var tone = STATUS_TONES[item.status] || 'neutral';
      return el('article', { class: 'pending-card' }, [
        el('div', { class: 'pending-head' }, [
          el('h2', { class: 'pending-title', text: item.title }),
          statusPill(item.status, tone, tone === 'amber' ? 'alert' : null)
        ]),
        el('p', { class: 'pending-desc', text: item.description })
      ]);
    });

    return el('div', { class: 'demo-panel' }, [
      el('section', { class: 'method-card' }, [
        el('h2', { class: 'block-title' }, [icon('alert'), 'Lo que queda por confirmar']),
        el('p', {
          class: 'block-text',
          text: 'Estos puntos no se convirtieron en productos ni precios inventados. Permanecen como pendientes explícitos y quedan fuera del catálogo hasta tener información verificada.'
        })
      ]),
      el('div', { class: 'pending-grid' }, cards)
    ]);
  }

  function demoComoFuncionaPanel() {
    var layers = catalog.layers.map(function (layer) {
      return el('li', { class: 'layer-item' }, [
        el('span', { class: 'layer-level', text: layer.level }),
        el('div', { class: 'layer-body' }, [
          el('span', { class: 'layer-title', text: layer.title }),
          el('span', { class: 'layer-route', text: layer.route }),
          el('p', { class: 'layer-desc', text: layer.description })
        ])
      ]);
    });

    var architecture = el('section', { class: 'method-card' }, [
      el('h2', { class: 'block-title' }, [icon('layers'), 'Arquitectura por capas']),
      el('p', {
        class: 'block-text',
        text: 'Cada nivel es una vista independiente con su propia URL en el hash, migas de pan, enlace para volver y estado activo en la navegación. Así puedes profundizar sin perder el contexto: Inicio → área o catálogo → categoría y subcategoría → ficha de producto.'
      }),
      el('ol', { class: 'layer-list' }, layers)
    ]);

    var stack = el('section', { class: 'method-card' }, [
      el('h2', { class: 'block-title' }, [icon('code'), 'Bajo el capó']),
      el('ul', { class: 'rule-list' }, [
        ruleItem('HTML semántico, CSS con tokens de diseño y JavaScript nativo: sin frameworks, sin npm y sin CDNs externos.'),
        ruleItem('Enrutador por hash con vistas separadas, soporte de Atrás/Adelante, rutas 404 y foco en el título al cambiar de página.'),
        ruleItem('Datos en SQLite (data/catalogo.db); server.py (Python estándar) los expone en /api/catalogo en modo solo lectura. Si la API no responde, la app usa data/catalog.json.'),
        ruleItem('Fuentes tipográficas e imágenes servidas localmente; el modo claro/oscuro se guarda en el navegador.'),
        el('li', { class: 'code-item' }, [
          el('pre', { class: 'code-block' }, [
            el('code', { text: 'python scripts/build_db.py\npython server.py\n\n# Abre http://127.0.0.1:4173' })
          ])
        ])
      ])
    ]);

    var ux = el('section', { class: 'method-card' }, [
      el('h2', { class: 'block-title' }, [icon('palette'), 'Tema, accesibilidad y movimiento']),
      el('ul', { class: 'rule-list' }, [
        ruleItem('Tema claro y oscuro reales con botón persistente (localStorage) y detección inicial de la preferencia del sistema.'),
        ruleItem('Foco visible, navegación completa por teclado, enlace para saltar al contenido, etiquetas asociadas y contadores aria-live.'),
        ruleItem('Diseño responsive para móvil, tablet y escritorio; animaciones sutiles que se desactivan con prefers-reduced-motion.'),
        ruleItem('Contraste revisado en ambos temas; los colores de variante son ilustrativos y se muestran con nombre además del tono.')
      ])
    ]);

    var security = el('section', { class: 'method-card' }, [
      el('h2', { class: 'block-title' }, [icon('shield'), 'Seguridad y límites']),
      el('ul', { class: 'rule-list' }, [
        ruleItem('Sin innerHTML con datos: todo el catálogo se pinta con DOM API y textContent; las URLs externas se validan antes de crear enlaces.'),
        ruleItem('CSP estricta sin scripts, estilos ni conexiones externas, más cabeceras X-Content-Type-Options, X-Frame-Options, Referrer-Policy, COOP/CORP y Permissions-Policy.'),
        ruleItem('SQLite en modo solo lectura; sin formularios, login, carrito, pagos ni escritura de datos. Sin secretos en el repositorio.'),
        ruleItem('HTTPS y HSTS quedan a cargo del proxy en producción (BEHIND_HTTPS_PROXY=1); ninguna web es «100 % segura»: revisa docs/SEGURIDAD.md antes de publicar.')
      ])
    ]);

    return el('div', { class: 'demo-panel' }, [
      el('div', { class: 'howto-grid' }, [
        architecture,
        el('div', { class: 'howto-stack' }, [stack, ux, security])
      ]),
      el('div', { class: 'demo-band' }, [
        el('div', { class: 'demo-band-copy' }, [
          icon('info'),
          el('span', { text: 'Esta demo no es una tienda: no hay ventas, envíos, pagos, stock real ni canales de contacto. «Consultar disponibilidad (demo)» solo explica el alcance.' })
        ]),
        el('a', { class: 'section-link', href: '#/demo/pendientes' }, ['Ver pendientes', icon('arrow-right')])
      ])
    ]);
  }

  function renderDemo(route) {
    var tab = route.tab || 'precios';
    var current = DEMO_TABS.filter(function (item) {
      return item.id === tab;
    })[0] || DEMO_TABS[0];
    var totalSources = 0;
    catalog.products.forEach(function (product) {
      totalSources += (product.sources || []).length;
    });

    var crumbs = [{ label: 'Inicio', href: '#/' }];
    if (tab === 'precios') {
      crumbs.push({ label: 'La demo' });
    } else {
      crumbs.push({ label: 'La demo', href: '#/demo/precios' });
      crumbs.push({ label: current.label });
    }

    var panel;
    if (tab === 'imagenes') {
      panel = demoImagenesPanel();
    } else if (tab === 'pendientes') {
      panel = demoPendientesPanel();
    } else if (tab === 'como-funciona') {
      panel = demoComoFuncionaPanel();
    } else {
      panel = demoPreciosPanel();
    }

    var view = el('div', { class: 'view' }, [
      el('div', { class: 'view-top' }, [
        breadcrumbs(crumbs),
        backLink('#/', 'Volver al inicio'),
        pageHead(
          'Transparencia',
          'La demo',
          'Precios de referencia, fuentes, créditos de imágenes, pendientes y cómo está armada esta demo. Todo lo que hay detrás del catálogo, explicado sin letra pequeña.',
          [
            statChip('piezas demo', String(catalog.products.length), true),
            statChip('fuentes de precio', String(totalSources), true),
            statChip('imágenes registradas', String(catalog.imageCredits.length), true)
          ]
        )
      ]),
      demoTabsNav(current.id),
      panel
    ]);

    return { node: view, title: 'La demo · ' + current.label };
  }

  /* ---------- Vista: 404 ---------- */
  function renderNotFound() {
    var view = el('div', { class: 'view' }, [
      el('div', { class: 'view-top' }, [
        breadcrumbs([{ label: 'Inicio', href: '#/' }, { label: 'Página no encontrada' }]),
        backLink('#/', 'Volver al inicio')
      ]),
      el('section', { class: 'not-found', 'aria-labelledby': 'nf-title' }, [
        el('p', { class: 'not-found-code', 'aria-hidden': 'true', text: '404' }),
        el('h1', { class: 'state-title', id: 'nf-title', text: 'No encontramos esta página' }),
        el('p', { class: 'state-text', text: 'El enlace puede estar incompleto o la pieza ya no forma parte de la demo. Revisa el catálogo o vuelve al inicio.' }),
        el('div', { class: 'state-actions' }, [
          el('a', { class: 'btn btn-primary', href: '#/catalogo', text: 'Ir al catálogo' }),
          el('a', { class: 'btn btn-outline', href: '#/', text: 'Volver al inicio' })
        ])
      ])
    ]);
    return { node: view, title: 'Página no encontrada' };
  }

  /* ---------- Render por ruta y arranque ---------- */
  function renderRoute() {
    var route = resolveRoute();
    state.route = route;
    setMenu(false);
    closeDialog();
    applyNavState(route);

    var output;
    switch (route.name) {
      case 'home':
        output = renderHome();
        break;
      case 'catalog':
      case 'category':
      case 'subcategory':
        output = renderCatalogView(route);
        break;
      case 'product':
        output = renderProduct(route);
        break;
      case 'precios':
        output = renderPrecios();
        break;
      case 'demo':
        output = renderDemo(route);
        break;
      default:
        output = renderNotFound();
        break;
    }

    var app = document.getElementById('app');
    clear(app);
    app.appendChild(output.node);
    document.title = output.title + ' · Accesorios Tuning (demo)';

    if (typeof output.afterMount === 'function') {
      output.afterMount();
    }

    window.scrollTo(0, 0);

    if (!state.isFirstRender) {
      var heading = output.node.querySelector('h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    }
    state.isFirstRender = false;
  }

  function renderLoadError() {
    var app = document.getElementById('app');
    if (!app) {
      return;
    }
    clear(app);
    app.appendChild(el('div', { class: 'view' }, [
      el('section', { class: 'state-panel', 'aria-labelledby': 'load-error-title' }, [
        el('span', { class: 'state-icon' }, icon('alert')),
        el('h1', { class: 'state-title', id: 'load-error-title', text: 'No se pudo cargar el catálogo demo' }),
        el('p', {
          class: 'state-text',
          text: 'Revisa que el servidor local esté activo (python server.py) y vuelve a intentarlo. La demo también puede leer data/catalog.json como respaldo.'
        }),
        el('div', { class: 'state-actions' }, [
          el('button', {
            class: 'btn btn-primary',
            type: 'button',
            onClick: function () {
              window.location.reload();
            }
          }, ['Reintentar'])
        ])
      ])
    ]));
    document.title = 'Catálogo no disponible · Accesorios Tuning (demo)';
  }

  function onHashChange() {
    setMenu(false);
    closeDialog();
    if (catalog) {
      renderRoute();
    }
  }

  function init() {
    bindStaticUi();
    loadCatalog().then(function (data) {
      catalog = data;
      indexCatalog();
      window.addEventListener('hashchange', onHashChange);
      renderRoute();
    }).catch(function () {
      renderLoadError();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ========================================
   Card Catalog — Application Logic
   ======================================== */

(function () {
  'use strict';

  // --- State ---
  let activeCategory = 'all';
  let activeSubtype = 'all';
  let searchQuery = '';
  let filteredCards = [...CARDS];
  let lightboxIndex = 0;

  // --- DOM Elements ---
  const cardGrid = document.getElementById('cardGrid');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  const subtypeRow = document.getElementById('subtypeRow');
  const totalCardsEl = document.getElementById('totalCards');
  const totalCategoriesEl = document.getElementById('totalCategories');

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxName = document.getElementById('lightboxName');
  const lightboxCategory = document.getElementById('lightboxCategory');
  const lightboxSubtype = document.getElementById('lightboxSubtype');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  // --- Init ---
  function init() {
    createParticles();
    updateStats();
    renderCards();
    bindEvents();
  }

  // --- Background Particles ---
  function createParticles() {
    const container = document.getElementById('bgParticles');
    const count = 30;
    for (let i = 0; i < count; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';
      particle.style.left = Math.random() * 100 + '%';
      particle.style.animationDelay = Math.random() * 8 + 's';
      particle.style.animationDuration = (6 + Math.random() * 6) + 's';
      particle.style.width = (1 + Math.random() * 2) + 'px';
      particle.style.height = particle.style.width;
      container.appendChild(particle);
    }
  }

  // --- Stats ---
  function updateStats() {
    const categories = new Set(CARDS.map(c => c.category));
    animateNumber(totalCardsEl, CARDS.length);
    animateNumber(totalCategoriesEl, categories.size);
  }

  function animateNumber(el, target) {
    let current = 0;
    const step = Math.max(1, Math.floor(target / 30));
    const interval = setInterval(() => {
      current += step;
      if (current >= target) {
        current = target;
        clearInterval(interval);
      }
      el.textContent = current;
    }, 30);
  }

  // --- Filter & Search ---
  function applyFilters() {
    filteredCards = CARDS.filter(card => {
      const matchCategory = activeCategory === 'all' || card.category === activeCategory;
      const matchSubtype = activeSubtype === 'all' || card.subtype === activeSubtype;
      const matchSearch = searchQuery === '' ||
        card.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSubtype && matchSearch;
    });

    // Deduplicate by thumbnail path
    const seen = new Set();
    filteredCards = filteredCards.filter(card => {
      if (seen.has(card.thumbnail)) return false;
      seen.add(card.thumbnail);
      return true;
    });

    renderCards();
    updateSubtypes();
  }

  function updateSubtypes() {
    // Get subtypes available in current category
    let relevantCards = CARDS;
    if (activeCategory !== 'all') {
      relevantCards = CARDS.filter(c => c.category === activeCategory);
    }
    const subtypes = [...new Set(relevantCards.map(c => c.subtype))].sort();

    subtypeRow.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.className = 'subtype-btn' + (activeSubtype === 'all' ? ' active' : '');
    allBtn.dataset.subtype = 'all';
    allBtn.textContent = 'All Types';
    allBtn.addEventListener('click', () => setSubtype('all'));
    subtypeRow.appendChild(allBtn);

    subtypes.forEach(sub => {
      const btn = document.createElement('button');
      btn.className = 'subtype-btn' + (activeSubtype === sub ? ' active' : '');
      btn.dataset.subtype = sub;
      btn.textContent = sub;
      btn.addEventListener('click', () => setSubtype(sub));
      subtypeRow.appendChild(btn);
    });
  }

  function setSubtype(subtype) {
    activeSubtype = subtype;
    applyFilters();
  }

  // --- Render Cards ---
  function renderCards() {
    cardGrid.innerHTML = '';

    if (filteredCards.length === 0) {
      cardGrid.style.display = 'none';
      emptyState.style.display = 'flex';
      return;
    }

    cardGrid.style.display = 'grid';
    emptyState.style.display = 'none';

    filteredCards.forEach((card, index) => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.style.animationDelay = `${Math.min(index * 0.04, 1)}s`;
      item.dataset.index = index;

      item.innerHTML = `
        <div class="card-thumb-wrapper loading">
          <img class="card-thumb" data-src="${card.thumbnail}" alt="${card.name}" loading="lazy">
        </div>
        <div class="card-info">
          <div class="card-name" title="${card.name}">${card.name}</div>
          <div class="card-badges">
            <span class="badge badge-category" data-cat="${card.category}">${card.category}</span>
            <span class="badge badge-subtype" data-sub="${card.subtype}">${card.subtype}</span>
          </div>
        </div>
      `;

      // Lazy load image
      const img = item.querySelector('.card-thumb');
      const wrapper = item.querySelector('.card-thumb-wrapper');

      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            img.src = img.dataset.src;
            img.onload = () => wrapper.classList.remove('loading');
            img.onerror = () => {
              wrapper.classList.remove('loading');
              wrapper.style.background = 'linear-gradient(135deg, #1a1a2e, #16213e)';
            };
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '200px' });
      observer.observe(wrapper);

      // Click to open lightbox
      item.addEventListener('click', () => openLightbox(index));

      cardGrid.appendChild(item);
    });
  }

  // --- Lightbox ---
  function openLightbox(index) {
    lightboxIndex = index;
    updateLightboxContent();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  function updateLightboxContent() {
    const card = filteredCards[lightboxIndex];
    if (!card) return;

    lightboxImg.src = card.thumbnail;
    lightboxImg.alt = card.name;
    lightboxName.textContent = card.name;
    lightboxCategory.textContent = card.category;
    lightboxCategory.dataset.cat = card.category;
    lightboxSubtype.textContent = card.subtype;
    lightboxSubtype.dataset.sub = card.subtype;
  }

  function navigateLightbox(direction) {
    lightboxIndex = (lightboxIndex + direction + filteredCards.length) % filteredCards.length;
    updateLightboxContent();
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Search
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      searchClear.classList.toggle('visible', searchQuery.length > 0);
      applyFilters();
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      searchClear.classList.remove('visible');
      applyFilters();
    });

    // Category filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeCategory = btn.dataset.filter;
        activeSubtype = 'all';
        applyFilters();
      });
    });

    // Lightbox
    lightboxClose.addEventListener('click', closeLightbox);
    lightboxBackdrop.addEventListener('click', closeLightbox);
    lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
    lightboxNext.addEventListener('click', () => navigateLightbox(1));

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'ArrowRight') navigateLightbox(1);
    });
  }

  // --- Start ---
  document.addEventListener('DOMContentLoaded', init);
})();

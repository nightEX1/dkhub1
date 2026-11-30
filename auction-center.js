(() => {
  const grid = document.getElementById('auction-grid');
  if (!grid) return;

  const featuredGrid = document.getElementById('featured-grid');
  const search = document.getElementById('auction-search-input');
  const empty = document.getElementById('auction-empty');
  const error = document.getElementById('auction-error');
  const summary = document.getElementById('auction-result-summary');
  const filterButtons = Array.from(document.querySelectorAll('.auction-filter-bar [data-filter]'));
  let auctions = [];
  let filter = 'all';
  let timer = null;
  let query = '';

  const currency = value => `฿${Number(value || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const dateValue = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const statusLabel = status => ({
    live: 'กำลังประมูล',
    upcoming: 'เร็ว ๆ นี้',
    completed: 'สิ้นสุดแล้ว',
    cancelled: 'ยกเลิกแล้ว'
  }[status] || 'ประมูล');

  function countdown(item) {
    const status = item.status;
    const target = dateValue(status === 'upcoming' ? item.starts_at : item.ends_at);
    if (!target || status === 'completed' || status === 'cancelled') return statusLabel(status);
    const left = Math.max(0, target.getTime() - Date.now());
    if (left === 0) return status === 'upcoming' ? 'กำลังจะเริ่ม' : 'กำลังปิดผล';
    const days = Math.floor(left / 86400000);
    const hours = Math.floor((left % 86400000) / 3600000);
    const minutes = Math.floor((left % 3600000) / 60000);
    const seconds = Math.floor((left % 60000) / 1000);
    return days ? `${days} วัน ${hours} ชม.` : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function createCard(item) {
    const card = document.createElement('article');
    card.className = 'auction-card';

    const imageWrap = document.createElement('div');
    imageWrap.className = 'auction-card-image';
    if (item.image_url) {
      const image = document.createElement('img');
      image.src = item.image_url;
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => {
        image.remove();
        const placeholder = document.createElement('div');
        placeholder.className = 'auction-no-image';
        placeholder.textContent = '◇';
        imageWrap.prepend(placeholder);
      }, { once: true });
      imageWrap.append(image);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'auction-no-image';
      placeholder.textContent = '◇';
      imageWrap.append(placeholder);
    }

    const status = document.createElement('span');
    status.className = `auction-status ${item.status}`;
    status.textContent = statusLabel(item.status);
    imageWrap.append(status);
    if (item.featured) {
      const featured = document.createElement('span');
      featured.className = 'auction-featured-tag';
      featured.textContent = 'แนะนำ';
      imageWrap.append(featured);
    }

    const body = document.createElement('div');
    body.className = 'auction-card-body';
    const category = document.createElement('div');
    category.className = 'auction-card-category';
    category.textContent = item.category || 'ประมูล';
    const title = document.createElement('h3');
    title.className = 'auction-card-title';
    title.textContent = item.title;
    const prices = document.createElement('div');
    prices.className = 'auction-price-pair';
    const starting = document.createElement('div');
    starting.innerHTML = '<span>ราคาเริ่มต้น</span>';
    const startingPrice = document.createElement('strong');
    startingPrice.textContent = currency(item.starting_price);
    starting.append(startingPrice);
    const current = document.createElement('div');
    current.className = 'auction-current-price';
    current.innerHTML = '<span>ราคาปัจจุบัน</span>';
    const currentPrice = document.createElement('strong');
    currentPrice.textContent = currency(item.current_price);
    current.append(currentPrice);
    prices.append(starting, current);

    const foot = document.createElement('div');
    foot.className = 'auction-card-foot';
    const bids = document.createElement('div');
    bids.className = 'auction-meta';
    bids.innerHTML = `<span>เสนอราคา</span>${Number(item.bid_count || 0).toLocaleString('th-TH')} ครั้ง`;
    const people = document.createElement('div');
    people.className = 'auction-meta';
    people.innerHTML = `<span>ผู้เข้าร่วม</span>${Number(item.participant_count || 0).toLocaleString('th-TH')} คน`;
    const time = document.createElement('div');
    time.className = 'auction-meta auction-card-countdown';
    const timeLabel = document.createElement('span');
    timeLabel.textContent = item.status === 'upcoming' ? 'เริ่มใน' : item.status === 'completed' ? 'สถานะ' : 'เหลือเวลา';
    const timeValue = document.createElement('strong');
    timeValue.className = 'auction-countdown';
    timeValue.dataset.auctionId = String(item.id);
    timeValue.textContent = countdown(item);
    time.append(timeLabel, timeValue);
    foot.append(bids, people, time);

    const link = document.createElement('a');
    link.className = `auction-card-link${item.status === 'cancelled' ? ' is-disabled' : ''}`;
    link.href = `home.php?auction=${encodeURIComponent(item.id)}#auctions`;
    link.dataset.auctionOpen = String(item.id);
    link.setAttribute('aria-label', `ดูการประมูล ${item.title}`);
    link.textContent = item.status === 'completed' ? 'ดูผลและประวัติราคา' : 'ดูรายละเอียดและร่วมประมูล';
    const arrow = document.createElement('span');
    arrow.textContent = '→';
    link.append(arrow);

    body.append(category, title, prices, foot, link);
    card.append(imageWrap, body);
    return card;
  }

  function putCards(target, items, showEmpty = false) {
    target.replaceChildren();
    if (showEmpty) empty.hidden = items.length > 0;
    if (!items.length) {
      if (showEmpty) {
        target.hidden = true;
      } else {
        target.hidden = false;
        const placeholder = document.createElement('div');
        placeholder.className = 'auction-loading';
        placeholder.textContent = 'ยังไม่มีรายการแนะนำ';
        target.append(placeholder);
      }
      return;
    }
    target.hidden = false;
    const fragment = document.createDocumentFragment();
    items.forEach(item => fragment.append(createCard(item)));
    target.append(fragment);
  }

  function filteredAuctions() {
    const now = Date.now();
    const term = query.toLocaleLowerCase();
    return auctions.filter(item => {
      const starts = dateValue(item.starts_at)?.getTime() || 0;
      const ends = dateValue(item.ends_at)?.getTime() || 0;
      const matchesSearch = !term || `${item.title} ${item.category}`.toLocaleLowerCase().includes(term);
      if (!matchesSearch) return false;
      if (filter === 'live') return item.status === 'live';
      if (filter === 'ending') return item.status === 'live' && ends > now && ends - now <= 3600000;
      if (filter === 'upcoming') return item.status === 'upcoming';
      if (filter === 'completed') return item.status === 'completed';
      if (filter === 'featured') return item.featured;
      return true;
    });
  }

  function render() {
    const featured = auctions.filter(item => item.featured && item.status !== 'cancelled').slice(0, 3);
    putCards(featuredGrid, featured);
    const visible = filteredAuctions();
    putCards(grid, visible, true);
    summary.textContent = `${visible.length.toLocaleString('th-TH')} รายการ${query ? ` · ค้นหา “${query}”` : ''}`;
    document.querySelectorAll('.auction-countdown').forEach(node => {
      const item = auctions.find(entry => String(entry.id) === node.dataset.auctionId);
      if (item) node.textContent = countdown(item);
    });
  }

  async function loadAuctions() {
    try {
      const params = new URLSearchParams({ filter: 'all', q: query });
      const response = await fetch(`services/auctions/list.php?${params}`, { cache: 'no-store', credentials: 'same-origin' });
      const payload = await response.json();
      if (!response.ok || payload.status !== 'success') throw new Error(payload.message || 'โหลดรายการไม่สำเร็จ');
      auctions = payload.auctions;
      error.hidden = true;
      render();
    } catch (reason) {
      error.textContent = reason.message || 'ไม่สามารถเชื่อมต่อข้อมูลประมูลได้';
      error.hidden = false;
      if (!auctions.length) {
        grid.replaceChildren();
        featuredGrid.replaceChildren();
      }
    }
  }

  filterButtons.forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.filter;
    filterButtons.forEach(item => item.classList.toggle('is-active', item === button));
    render();
  }));
  grid.addEventListener('click', event => {
    const trigger = event.target.closest('[data-auction-open]');
    if (!trigger || trigger.classList.contains('is-disabled')) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent('auction:open', {
      detail: { auctionId: Number(trigger.dataset.auctionOpen) }
    }));
  });
  featuredGrid.addEventListener('click', event => {
    const trigger = event.target.closest('[data-auction-open]');
    if (!trigger || trigger.classList.contains('is-disabled')) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent('auction:open', {
      detail: { auctionId: Number(trigger.dataset.auctionOpen) }
    }));
  });
  let searchTimer = null;
  search.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      query = search.value.trim();
      loadAuctions();
    }, 250);
  });
  loadAuctions();
  window.setInterval(loadAuctions, 10000);
  timer = window.setInterval(() => {
    document.querySelectorAll('.auction-countdown').forEach(node => {
      const item = auctions.find(entry => String(entry.id) === node.dataset.auctionId);
      if (item) node.textContent = countdown(item);
    });
  }, 1000);
  window.addEventListener('pagehide', () => {
    if (timer) window.clearInterval(timer);
  }, { once: true });
})();

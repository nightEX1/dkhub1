(() => {
  const config = window.AUCTION_DETAIL;
  const canvas = document.getElementById('auction-candles');
  if (!config || !canvas) return;

  const modal = document.getElementById('auction-detail-modal');
  const closeButton = document.getElementById('auction-detail-close');
  const originalTitle = document.title;
  const ctx = canvas.getContext('2d');
  const refs = {
    category: document.getElementById('auction-category'),
    status: document.getElementById('auction-status'),
    title: document.getElementById('auction-title'),
    description: document.getElementById('auction-description'),
    photo: document.getElementById('auction-photo'),
    image: document.getElementById('auction-image'),
    current: document.getElementById('auction-current-price'),
    leader: document.getElementById('auction-leader'),
    countdown: document.getElementById('auction-countdown'),
    countdownLabel: document.getElementById('auction-countdown-label'),
    minIncrement: document.getElementById('auction-min-increment'),
    bidCount: document.getElementById('auction-bid-count'),
    participantCount: document.getElementById('auction-participant-count'),
    starting: document.getElementById('auction-starting-price'),
    extensionCount: document.getElementById('auction-extension-count'),
    terms: document.getElementById('auction-terms'),
    history: document.getElementById('auction-bid-history'),
    form: document.getElementById('auction-bid-form'),
    amount: document.getElementById('auction-bid-amount'),
    submit: document.getElementById('auction-bid-submit'),
    bidHint: document.getElementById('auction-bid-hint'),
    paymentBox: document.getElementById('auction-payment-box'),
    paymentCopy: document.getElementById('auction-payment-copy'),
    payButton: document.getElementById('auction-pay-button'),
    watch: document.getElementById('auction-watch'),
    watchSide: document.getElementById('auction-watch-side'),
    report: document.getElementById('auction-report'),
    error: document.getElementById('auction-detail-error'),
    toast: document.getElementById('auction-toast'),
    tooltip: document.getElementById('auction-chart-tooltip'),
    readout: document.getElementById('auction-candle-readout'),
  };
  const timeframeButtons = Array.from(document.querySelectorAll('[data-timeframe]'));
  const chart = { data: [], timeframe: '1m', zoom: 1, offset: 0, pointer: null, drag: null };
  const seenNotifications = new Set();
  let latest = null;
  let activeRequest = null;
  let lastBidCount = -1;
  let refreshCandlesAfterPoll = false;
  let pendingKey = null;
  let toastTimer = null;
  let stateTimer = null;
  let candleTimer = null;
  let countdownTimer = null;
  let returnFocus = null;

  const currency = value => `฿${Number(value || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const parseDate = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const thaiDateTime = value => {
    const date = parseDate(value);
    return date ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'medium' }).format(date) : '—';
  };
  const statusText = status => ({
    live: 'กำลังประมูล · เปิดรับราคา',
    upcoming: 'เร็ว ๆ นี้ · ยังไม่เปิดรับราคา',
    completed: 'สิ้นสุดแล้ว · ปิดประมูล',
    cancelled: 'ยกเลิกการประมูล',
    draft: 'แบบร่าง'
  }[status] || 'สถานะไม่ทราบ');

  function showToast(message) {
    refs.toast.textContent = message;
    refs.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { refs.toast.hidden = true; }, 4500);
  }

  function countdownTick() {
    if (!latest) return;
    const auction = latest.auction;
    const upcoming = auction.status === 'upcoming';
    const target = parseDate(upcoming ? auction.starts_at : auction.ends_at);
    refs.countdownLabel.textContent = upcoming ? 'เริ่มประมูลใน' : 'เวลาที่เหลือ';
    if (!target || auction.status === 'completed' || auction.status === 'cancelled') {
      refs.countdown.textContent = statusText(auction.status);
      return;
    }
    const secondsLeft = Math.max(0, Math.floor((target.getTime() - Date.now()) / 1000));
    if (secondsLeft === 0) {
      refs.countdown.textContent = upcoming ? 'กำลังจะเริ่ม' : 'กำลังปิดผล';
      return;
    }
    const days = Math.floor(secondsLeft / 86400);
    const hours = Math.floor((secondsLeft % 86400) / 3600);
    const minutes = Math.floor((secondsLeft % 3600) / 60);
    const seconds = secondsLeft % 60;
    refs.countdown.textContent = days
      ? `${days} วัน ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
      : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function renderHistory(bids) {
    refs.history.replaceChildren();
    if (!bids.length) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 6;
      cell.className = 'auction-no-bids';
      cell.textContent = 'ยังไม่มีการเสนอราคาในรายการนี้';
      row.append(cell);
      refs.history.append(row);
      return;
    }
    const fragment = document.createDocumentFragment();
    [...bids].reverse().forEach(bid => {
      const row = document.createElement('tr');
      const values = [
        `#${Number(bid.sequence_number).toLocaleString('th-TH')}`,
        `ราคา-${String(bid.id).padStart(6, '0')}`,
        bid.username_masked || 'สมาชิก',
        thaiDateTime(bid.created_at),
        'ยืนยันแล้ว',
        currency(bid.amount),
      ];
      values.forEach((value, index) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        if (index === 5) cell.style.fontWeight = '700';
        row.append(cell);
      });
      fragment.append(row);
    });
    refs.history.append(fragment);
  }

  function setWatchButtons(watching) {
    [refs.watch, refs.watchSide].forEach(button => {
      if (!button) return;
      button.hidden = !config.loggedIn;
      button.textContent = watching ? 'เลิกติดตาม' : 'ติดตามรายการ';
    });
  }

  function renderState(payload) {
    latest = payload;
    const auction = payload.auction;
    refs.category.textContent = auction.category || 'ประมูล';
    refs.status.textContent = statusText(auction.status);
    refs.title.textContent = auction.title;
    refs.description.textContent = auction.description;
    refs.current.textContent = currency(auction.current_price);
    refs.leader.textContent = auction.highest_bidder || 'ยังไม่มีผู้เสนอราคา';
    refs.minIncrement.textContent = currency(auction.min_increment);
    refs.bidCount.textContent = Number(auction.bid_count).toLocaleString('th-TH');
    refs.participantCount.textContent = Number(auction.participant_count).toLocaleString('th-TH');
    refs.starting.textContent = currency(auction.starting_price);
    refs.extensionCount.textContent = `${Number(auction.extensions_used || 0).toLocaleString('th-TH')} / ${Number(auction.anti_snipe_max_extensions || 0).toLocaleString('th-TH')}`;
    refs.terms.textContent = auction.terms;
    document.title = `${auction.title} — ประมูล | ${originalTitle}`;

    if (auction.image_url) {
      refs.image.src = auction.image_url;
      refs.image.alt = auction.title;
      refs.photo.hidden = false;
      refs.image.onerror = () => { refs.photo.hidden = true; };
    } else {
      refs.photo.hidden = true;
      refs.image.removeAttribute('src');
    }

    const canBid = config.loggedIn && auction.status === 'live';
    refs.submit.disabled = !canBid;
    refs.amount.disabled = !canBid;
    if (!config.loggedIn) {
      refs.bidHint.replaceChildren(document.createTextNode('เข้าสู่ระบบเพื่อเสนอราคา · '));
      const login = document.createElement('a');
      const redirect = `home.php?auction=${Number(config.auctionId)}#auctions`;
      login.href = `login.php?redirect=${encodeURIComponent(redirect)}`;
      login.textContent = 'เข้าสู่ระบบ';
      refs.bidHint.append(login);
    } else if (auction.status !== 'live') {
      refs.bidHint.textContent = auction.status === 'upcoming' ? 'รายการนี้ยังไม่เริ่มเปิดรับราคา' : 'รายการนี้ปิดรับราคาแล้ว';
    } else {
      refs.bidHint.textContent = 'ราคาและเวลาจะถูกตรวจสอบจากเซิร์ฟเวอร์ทุกครั้ง ระบบไม่หักเงินจนกว่าจะชนะและชำระเงิน';
    }
    const minimum = Number(auction.minimum_next_bid);
    refs.amount.min = String(minimum);
    if (!refs.amount.value || Number(refs.amount.value) < minimum) refs.amount.value = minimum.toFixed(2);
    if (auction.status !== 'live') refs.amount.value = '';

    const shouldShowPayment = Boolean(payload.payment);
    refs.paymentBox.classList.toggle('is-visible', shouldShowPayment);
    if (payload.payment) {
      refs.paymentCopy.textContent = `${currency(payload.payment.amount)} · ชำระก่อน ${thaiDateTime(payload.payment.deadline)}`;
      refs.payButton.disabled = false;
    }
    if (auction.status === 'completed') {
      refs.submit.textContent = 'ปิดรับราคาแล้ว';
    } else {
      refs.submit.textContent = 'เสนอราคา';
    }
    refs.report.hidden = !config.loggedIn;

    if (payload.watching !== undefined) setWatchButtons(payload.watching);
    else if (!config.loggedIn) setWatchButtons(false);

    renderHistory(payload.bids || []);
    if (Array.isArray(payload.candles)) {
      chart.data = payload.candles;
      drawChart();
    }
    const bidCount = Number(auction.bid_count);
    const hasNewBids = lastBidCount >= 0 && bidCount > lastBidCount;
    if (hasNewBids && !Array.isArray(payload.candles)) {
      refreshCandlesAfterPoll = true;
    }
    countdownTick();
    (payload.notifications || []).forEach(notification => {
      if (!seenNotifications.has(notification.id)) {
        seenNotifications.add(notification.id);
        showToast(notification.message);
      }
    });

    if (hasNewBids) showToast('มีการเสนอราคาใหม่');
    lastBidCount = bidCount;
    refs.error.hidden = true;
  }

  async function loadState(includeCandles = false) {
    if (!config.auctionId || (modal && modal.hidden)) return;
    if (activeRequest && activeRequest.auctionId === Number(config.auctionId)) return;
    if (activeRequest) activeRequest.controller.abort();
    const request = { auctionId: Number(config.auctionId), controller: new AbortController() };
    activeRequest = request;
    try {
      const params = new URLSearchParams({
        id: String(request.auctionId),
        timeframe: chart.timeframe,
        candles: includeCandles ? '1' : '0',
      });
      const response = await fetch(`services/auctions/state.php?${params}`, {
        cache: 'no-store',
        credentials: 'same-origin',
        signal: request.controller.signal,
      });
      const payload = await response.json();
      if (!response.ok || payload.status !== 'success') throw new Error(payload.message || 'ไม่สามารถโหลดข้อมูลได้');
      if (request.auctionId !== Number(config.auctionId) || (modal && modal.hidden)) return;
      renderState(payload);
    } catch (reason) {
      if (reason.name === 'AbortError') return;
      refs.error.textContent = reason.message || 'ไม่สามารถเชื่อมต่อข้อมูลประมูลได้';
      refs.error.hidden = false;
    } finally {
      if (activeRequest === request) activeRequest = null;
      if (refreshCandlesAfterPoll && !request.controller.signal.aborted && !(modal && modal.hidden)) {
        refreshCandlesAfterPoll = false;
        window.setTimeout(() => loadState(true), 0);
      }
    }
  }

  async function postForm(url, data) {
    const body = new URLSearchParams(data);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
      credentials: 'same-origin',
    });
    const payload = await response.json();
    if (!response.ok || payload.status !== 'success') throw new Error(payload.message || 'ดำเนินการไม่สำเร็จ');
    return payload;
  }

  function createIdempotencyKey() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
      const random = Math.random() * 16 | 0;
      return (character === 'x' ? random : (random & 3 | 8)).toString(16);
    });
  }

  refs.form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!config.loggedIn || !latest || latest.auction.status !== 'live') return;
    refs.submit.disabled = true;
    if (!pendingKey) pendingKey = createIdempotencyKey();
    try {
      const result = await postForm('services/auctions/bid.php', {
        auction_id: String(config.auctionId),
        amount: refs.amount.value,
        idempotency_key: pendingKey,
        csrf_token: config.csrfToken,
      });
      pendingKey = null;
      showToast(result.message || 'บันทึกการเสนอราคาแล้ว');
      await loadState(true);
    } catch (reason) {
      showToast(reason.message || 'เสนอราคาไม่สำเร็จ');
    } finally {
      refs.submit.disabled = !latest || latest.auction.status !== 'live';
    }
  });

  async function toggleWatch() {
    if (!config.loggedIn) return;
    [refs.watch, refs.watchSide].filter(Boolean).forEach(button => { button.disabled = true; });
    try {
      const result = await postForm('services/auctions/watch.php', {
        auction_id: String(config.auctionId),
        csrf_token: config.csrfToken,
      });
      setWatchButtons(result.watching);
    } catch (reason) {
      showToast(reason.message || 'บันทึกรายการโปรดไม่สำเร็จ');
    } finally {
      [refs.watch, refs.watchSide].filter(Boolean).forEach(button => { button.disabled = false; });
    }
  }
  if (refs.watch) refs.watch.addEventListener('click', toggleWatch);
  if (refs.watchSide) refs.watchSide.addEventListener('click', toggleWatch);

  refs.report.addEventListener('click', async () => {
    const reason = window.prompt('ระบุเหตุผลที่ต้องการแจ้งทีมงาน (ไม่เกิน 1,000 ตัวอักษร)');
    if (!reason) return;
    refs.report.disabled = true;
    try {
      await postForm('services/auctions/complaint.php', {
        auction_id: String(config.auctionId),
        reason,
        csrf_token: config.csrfToken,
      });
      showToast('ส่งข้อร้องเรียนให้ทีมงานตรวจสอบแล้ว');
    } catch (error) {
      showToast(error.message || 'ส่งข้อร้องเรียนไม่สำเร็จ');
    } finally {
      refs.report.disabled = false;
    }
  });

  refs.payButton.addEventListener('click', async () => {
    refs.payButton.disabled = true;
    try {
      const result = await postForm('services/auctions/pay.php', {
        auction_id: String(config.auctionId),
        csrf_token: config.csrfToken,
      });
      showToast(result.message || 'ชำระเงินสำเร็จ');
      await loadState(true);
    } catch (reason) {
      showToast(reason.message || 'ชำระเงินไม่สำเร็จ');
      refs.payButton.disabled = false;
    }
  });

  function chartLayout() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height, left: 13, top: 16, right: 68, bottom: 30 };
  }

  function drawChart() {
    if (!ctx) return;
    const { width, height, left, top, right, bottom } = chartLayout();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#08090b';
    ctx.fillRect(0, 0, width, height);
    const plotWidth = Math.max(0, width - left - right);
    const plotHeight = Math.max(0, height - top - bottom);
    ctx.font = '10px "Space Grotesk", sans-serif';
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#25282e';
    ctx.fillStyle = '#858c96';

    const visibleCount = Math.max(5, Math.floor((plotWidth / 9) / chart.zoom));
    const end = Math.max(0, chart.data.length - chart.offset);
    const start = Math.max(0, end - visibleCount);
    const bars = chart.data.slice(start, end);

    for (let index = 0; index <= 5; index++) {
      const y = top + plotHeight * index / 5;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + plotWidth, y);
      ctx.stroke();
    }
    for (let index = 0; index <= 5; index++) {
      const x = left + plotWidth * index / 5;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + plotHeight);
      ctx.stroke();
    }

    if (!bars.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#a1a7b0';
      ctx.fillText('ไม่มีราคาเสนอในช่วงเวลานี้', left + plotWidth / 2, top + plotHeight / 2);
      ctx.textAlign = 'left';
      updateReadout(null);
      refs.tooltip.style.display = 'none';
      return;
    }

    let min = Math.min(...bars.map(item => item.low));
    let max = Math.max(...bars.map(item => item.high));
    if (max === min) {
      const pad = Math.max(max * .01, .01);
      max += pad;
      min = Math.max(0, min - pad);
    }
    const padding = (max - min) * .08;
    min = Math.max(0, min - padding);
    max += padding;
    const yFor = price => top + (max - price) / (max - min) * plotHeight;

    ctx.textAlign = 'right';
    ctx.fillStyle = '#a5abb4';
    for (let index = 0; index <= 5; index++) {
      const value = max - (max - min) * index / 5;
      ctx.fillText(value.toLocaleString('th-TH', { maximumFractionDigits: 2 }), width - 8, top + plotHeight * index / 5 + 3);
    }
    ctx.textAlign = 'left';

    const spacing = plotWidth / Math.max(1, visibleCount);
    const bodyWidth = Math.max(2, Math.min(13, spacing * .58));
    bars.forEach((bar, index) => {
      const x = left + (index + .5) * spacing;
      const highY = yFor(bar.high);
      const lowY = yFor(bar.low);
      const openY = yFor(bar.open);
      const closeY = yFor(bar.close);
      ctx.strokeStyle = '#f0f2f5';
      ctx.fillStyle = '#f0f2f5';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, highY);
      ctx.lineTo(x, lowY);
      ctx.stroke();
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.max(1, Math.abs(closeY - openY));
      if (bar.close >= bar.open) {
        ctx.fillRect(x - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);
      } else {
        ctx.fillStyle = '#08090b';
        ctx.fillRect(x - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);
        ctx.strokeRect(x - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);
      }
    });

    ctx.fillStyle = '#9ba2ac';
    ctx.font = '9px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    const timeLabel = value => new Intl.DateTimeFormat('th-TH', {
      timeZone: 'Asia/Bangkok',
      month: 'short',
      day: '2-digit',
      hour: chart.timeframe === '1d' ? undefined : '2-digit',
      minute: chart.timeframe === '1d' ? undefined : '2-digit',
    }).format(new Date(value * 1000));
    for (let index = 0; index <= 4; index++) {
      const dataIndex = Math.min(bars.length - 1, Math.floor(index * (bars.length - 1) / 4));
      const labelX = left + (dataIndex + .5) * spacing;
      ctx.fillText(timeLabel(bars[dataIndex].time), labelX, height - 8);
    }
    ctx.textAlign = 'left';

    let selected = null;
    if (chart.pointer && chart.pointer.x >= left && chart.pointer.x <= left + plotWidth && chart.pointer.y >= top && chart.pointer.y <= top + plotHeight) {
      const visibleIndex = Math.max(0, Math.min(bars.length - 1, Math.floor((chart.pointer.x - left) / spacing)));
      selected = bars[visibleIndex];
      const x = left + (visibleIndex + .5) * spacing;
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = '#9da4ae';
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + plotHeight);
      ctx.moveTo(left, chart.pointer.y);
      ctx.lineTo(left + plotWidth, chart.pointer.y);
      ctx.stroke();
      ctx.restore();
      refs.tooltip.textContent = `${timeLabel(selected.time)}\nO ${currency(selected.open)}  H ${currency(selected.high)}\nL ${currency(selected.low)}  C ${currency(selected.close)}`;
      refs.tooltip.style.display = 'block';
      refs.tooltip.style.left = `${Math.min(width - 230, Math.max(5, x + 12))}px`;
      refs.tooltip.style.top = `${Math.max(4, Math.min(height - 74, chart.pointer.y + 10))}px`;
    } else {
      refs.tooltip.style.display = 'none';
    }
    updateReadout(selected || bars[bars.length - 1]);
  }

  function updateReadout(bar) {
    const values = bar ? [bar.open, bar.high, bar.low, bar.close].map(value => currency(value)) : ['—', '—', '—', '—'];
    const labels = ['O', 'H', 'L', 'C'];
    refs.readout.replaceChildren();
    values.forEach((value, index) => {
      const item = document.createElement('span');
      item.append(document.createTextNode(labels[index]));
      const strong = document.createElement('strong');
      strong.textContent = value;
      item.append(strong);
      refs.readout.append(item);
    });
  }

  canvas.addEventListener('pointermove', event => {
    const bounds = canvas.getBoundingClientRect();
    const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    if (chart.drag) {
      const delta = point.x - chart.drag.x;
      const perBar = Math.max(5, bounds.width / 80);
      chart.offset = Math.max(0, Math.min(chart.data.length, chart.drag.offset + Math.round(delta / perBar)));
    } else {
      chart.pointer = point;
    }
    drawChart();
  });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    chart.drag = { x: event.clientX - canvas.getBoundingClientRect().left, offset: chart.offset };
    chart.pointer = null;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', () => { chart.drag = null; });
  canvas.addEventListener('pointercancel', () => { chart.drag = null; });
  canvas.addEventListener('pointerleave', () => {
    if (!chart.drag) {
      chart.pointer = null;
      refs.tooltip.style.display = 'none';
      drawChart();
    }
  });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    chart.zoom = Math.max(.45, Math.min(4, chart.zoom * (event.deltaY < 0 ? 1.15 : .87)));
    drawChart();
  }, { passive: false });
  document.getElementById('auction-zoom-in').addEventListener('click', () => { chart.zoom = Math.min(4, chart.zoom * 1.2); drawChart(); });
  document.getElementById('auction-zoom-out').addEventListener('click', () => { chart.zoom = Math.max(.45, chart.zoom / 1.2); drawChart(); });
  timeframeButtons.forEach(button => button.addEventListener('click', () => {
    chart.timeframe = button.dataset.timeframe;
    chart.offset = 0;
    timeframeButtons.forEach(item => item.classList.toggle('is-active', item === button));
    loadState(true);
  }));
  if ('ResizeObserver' in window) new ResizeObserver(drawChart).observe(canvas.parentElement);
  else window.addEventListener('resize', drawChart);

  function modalUrl(auctionId) {
    const url = new URL(window.location.href);
    if (auctionId) url.searchParams.set('auction', String(auctionId));
    else url.searchParams.delete('auction');
    url.hash = 'auctions';
    return `${url.pathname}${url.search}${url.hash}`;
  }

  function startPolling() {
    window.clearInterval(stateTimer);
    window.clearInterval(candleTimer);
    window.clearInterval(countdownTimer);
    loadState(true);
    stateTimer = window.setInterval(() => loadState(false), 3500);
    candleTimer = window.setInterval(() => loadState(true), 15000);
    countdownTimer = window.setInterval(countdownTick, 1000);
  }

  function openAuction(auctionId, { push = true } = {}) {
    const id = Number(auctionId);
    if (!modal || !Number.isInteger(id) || id < 1) return;
    if (modal.hidden) returnFocus = document.activeElement;
    if (Number(config.auctionId) !== id) {
      if (activeRequest) activeRequest.controller.abort();
      activeRequest = null;
      latest = null;
      lastBidCount = -1;
      pendingKey = null;
      refreshCandlesAfterPoll = false;
      chart.data = [];
      chart.offset = 0;
      refs.error.hidden = true;
      drawChart();
    }
    config.auctionId = id;
    modal.hidden = false;
    document.body.classList.add('home-auction-modal-open');
    if (push) {
      window.history.pushState({ auctionModal: id }, '', modalUrl(id));
    } else if (window.location.hash !== '#auctions') {
      window.history.replaceState(window.history.state, '', modalUrl(id));
    }
    closeButton.focus();
    startPolling();
    window.requestAnimationFrame(drawChart);
  }

  function closeAuction({ fromHistory = false } = {}) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('home-auction-modal-open');
    window.clearInterval(stateTimer);
    window.clearInterval(candleTimer);
    window.clearInterval(countdownTimer);
    stateTimer = candleTimer = countdownTimer = null;
    if (activeRequest) activeRequest.controller.abort();
    activeRequest = null;
    config.auctionId = 0;
    latest = null;
    document.title = originalTitle;
    if (!fromHistory) {
      window.history.replaceState(window.history.state, '', modalUrl(0));
    }
    if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
  }

  window.addEventListener('auction:open', event => {
    openAuction(event.detail && event.detail.auctionId);
  });
  window.addEventListener('popstate', () => {
    const requestedId = Number(new URLSearchParams(window.location.search).get('auction'));
    if (requestedId > 0) openAuction(requestedId, { push: false });
    else closeAuction({ fromHistory: true });
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-auction-close]')) closeAuction();
  });
  if (closeButton) closeButton.addEventListener('click', () => closeAuction());
  document.addEventListener('keydown', event => {
    if (!modal || modal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAuction();
    } else if (event.key === 'Tab') {
      const focusable = Array.from(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])'))
        .filter(element => !element.hidden);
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
    }
  });

  if (config.auctionId > 0) openAuction(config.auctionId, { push: false });
})();

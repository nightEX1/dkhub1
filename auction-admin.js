(() => {
  const config = window.AUCTION_ADMIN;
  if (!config) return;

  const refs = {
    kpis: document.getElementById('auction-admin-kpis'),
    formBox: document.getElementById('auction-form-box'),
    form: document.getElementById('auction-admin-form'),
    formTitle: document.getElementById('auction-form-title'),
    formSubmit: document.getElementById('auction-form-submit'),
    formNotice: document.getElementById('auction-admin-notice'),
    auctionRows: document.getElementById('admin-auction-list'),
    riskEvents: document.getElementById('admin-risk-events'),
    riskAccounts: document.getElementById('admin-risk-accounts'),
    payments: document.getElementById('admin-auction-payments'),
    complaints: document.getElementById('admin-auction-complaints'),
    audit: document.getElementById('admin-auction-audit'),
    error: document.getElementById('auction-admin-error'),
    toast: document.getElementById('auction-admin-toast'),
  };
  let dashboard = null;
  let editingId = null;
  let toastTimer = null;

  const fmtMoney = value => `฿${Number(value || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtDate = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' }).format(date);
  };
  const statusLabel = status => ({
    live: 'กำลังประมูล',
    scheduled: 'กำลังจะเริ่ม',
    completed: 'สิ้นสุดแล้ว',
    cancelled: 'ยกเลิกแล้ว',
    draft: 'แบบร่าง',
    payment_pending: 'รอชำระ',
    paid: 'ชำระแล้ว',
    forfeited: 'ไม่ชำระ',
    refunded: 'คืนเงิน',
    unsold: 'ไม่มีผู้ชนะ',
    awaiting_payment: 'รอชำระ',
    expired: 'หมดเวลา',
  }[status] || 'ไม่ทราบสถานะ');
  const riskLevelLabel = level => ({
    low: 'ความเสี่ยงต่ำ',
    medium: 'ความเสี่ยงปานกลาง',
    high: 'ความเสี่ยงสูง',
    critical: 'ความเสี่ยงวิกฤต',
  }[String(level || '').toLowerCase()] || 'ไม่ทราบระดับ');
  const riskEventLabel = type => ({
    seller_self_bid: 'ผู้ขายเสนอราคาสินค้าตนเอง',
    bid_rate_limited: 'เสนอราคาถี่เกินกำหนด',
    duplicate_bid_request: 'ส่งคำขอเสนอราคาซ้ำ',
    bid_rejected_below_minimum: 'เสนอราคาต่ำกว่าขั้นต่ำ',
    rapid_bid_pattern: 'เสนอราคาหลายครั้งในช่วงสั้น',
    repeat_nonpayment_pattern: 'ชนะประมูลแต่ไม่ชำระซ้ำ',
  }[type] || 'กิจกรรมเสนอราคาที่ควรตรวจสอบ');
  const auditActionLabel = action => ({
    winner_payment_offered: 'ส่งข้อเสนอชำระเงินให้ผู้ชนะ',
    auction_completed_unsold: 'ปิดประมูลโดยไม่มีผู้ชนะ',
    auction_completed: 'ปิดประมูลและบันทึกผล',
    winner_payment_expired: 'ข้อเสนอชำระเงินหมดอายุ',
    auction_no_next_winner: 'ไม่มีผู้ชนะลำดับถัดไป',
    bid_accepted: 'ยืนยันราคาเสนอ',
    complaint_submitted: 'ส่งข้อร้องเรียน',
    winner_paid: 'ผู้ชนะชำระเงินแล้ว',
    auction_cancelled: 'ยกเลิกการประมูล',
    auction_closed: 'ปิดการประมูล',
    risk_event_reviewed: 'ตรวจสอบเหตุการณ์ความเสี่ยง',
    complaint_reviewed: 'ตรวจสอบข้อร้องเรียน',
    auction_created: 'สร้างรายการประมูล',
    auction_updated: 'แก้ไขรายการประมูล',
    fulfillment_recorded: 'บันทึกการจัดส่ง',
  }[action] || 'ดำเนินการในระบบ');

  function showToast(message) {
    refs.toast.textContent = message;
    refs.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { refs.toast.hidden = true; }, 4000);
  }

  function emptyRow(target, text, cols) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = cols;
    cell.textContent = text;
    row.append(cell);
    target.replaceChildren(row);
  }

  function addCell(row, value, options = {}) {
    const cell = document.createElement('td');
    if (options.small) {
      const main = document.createElement('span');
      main.textContent = value || '';
      const detail = document.createElement('small');
      detail.textContent = options.small;
      cell.append(main, detail);
    } else {
      cell.textContent = value == null ? '' : String(value);
    }
    row.append(cell);
    return cell;
  }

  function addButton(parent, text, handler, className = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    if (className) button.className = className;
    button.addEventListener('click', handler);
    parent.append(button);
    return button;
  }

  function renderSummary(summary) {
    const items = [
      ['กำลังประมูล', summary.live],
      ['กำลังจะเริ่ม', summary.upcoming],
      ['ความเสี่ยงรอตรวจ', summary.pending_risks],
      ['บัญชีความเสี่ยงสูง', summary.high_risk_accounts],
      ['การเสนอราคาที่ถูกปฏิเสธ', summary.rejected_bids],
      ['คำขอเสนอราคาซ้ำ', summary.duplicate_requests],
    ];
    refs.kpis.replaceChildren();
    items.forEach(([label, count]) => {
      const card = document.createElement('div');
      card.className = 'auction-admin-kpi';
      const name = document.createElement('span');
      name.textContent = label;
      const value = document.createElement('strong');
      value.textContent = Number(count || 0).toLocaleString('th-TH');
      card.append(name, value);
      refs.kpis.append(card);
    });
  }

  function toLocalInput(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  function setDefaultTimes() {
    const start = new Date(Date.now() + 5 * 60000);
    start.setSeconds(0, 0);
    const end = new Date(start.getTime() + 60 * 60000);
    refs.form.elements.starts_at.value = toLocalInput(start.toISOString());
    refs.form.elements.ends_at.value = toLocalInput(end.toISOString());
  }

  function openCreateForm(auction = null) {
    editingId = auction ? Number(auction.id) : null;
    refs.form.reset();
    refs.formBox.hidden = false;
    refs.formTitle.textContent = editingId ? `แก้ไขรายการ #${editingId}` : 'สร้างรายการประมูล';
    refs.formSubmit.textContent = editingId ? 'บันทึกการแก้ไข' : 'สร้างรายการ';
    refs.formNotice.hidden = true;
    if (auction) {
      Object.entries({
        title: auction.title,
        category: auction.category,
        description: auction.description,
        image_url: auction.image_url,
        starting_price: auction.starting_price,
        min_increment: auction.min_increment,
        starts_at: toLocalInput(`${auction.starts_at.replace(' ', 'T')}Z`),
        ends_at: toLocalInput(`${auction.ends_at.replace(' ', 'T')}Z`),
        anti_snipe_window_seconds: auction.anti_snipe_window_seconds,
        anti_snipe_extension_seconds: auction.anti_snipe_extension_seconds,
        anti_snipe_max_extensions: auction.anti_snipe_max_extensions,
        payment_hours: auction.payment_hours,
        nonpayment_action: auction.nonpayment_action,
        terms: auction.terms,
      }).forEach(([name, value]) => { refs.form.elements[name].value = value ?? ''; });
      refs.form.elements.featured.checked = Number(auction.featured) === 1;
    } else {
      setDefaultTimes();
    }
    refs.formBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderAuctions(items) {
    refs.auctionRows.replaceChildren();
    if (!items.length) return emptyRow(refs.auctionRows, 'ยังไม่มีรายการประมูล', 6);
    items.forEach(auction => {
      const row = document.createElement('tr');
      addCell(row, auction.title, { small: `${auction.category || 'ไม่มีหมวดหมู่'} · #${auction.id}` });
      addCell(row, statusLabel(auction.status), { small: `ผู้สร้าง ${auction.creator_name}` });
      addCell(row, fmtMoney(auction.current_price), { small: `เริ่ม ${fmtMoney(auction.starting_price)}` });
      addCell(row, `${Number(auction.bid_count).toLocaleString('th-TH')} ครั้ง`, { small: `${Number(auction.participant_count).toLocaleString('th-TH')} คน` });
      addCell(row, fmtDate(auction.ends_at), { small: `เริ่ม ${fmtDate(auction.starts_at)}` });
      const actions = document.createElement('td');
      if (['scheduled', 'draft'].includes(auction.status) && Number(auction.bid_count) === 0) {
        addButton(actions, 'แก้ไข', () => openCreateForm(auction));
      }
      if (['live', 'scheduled'].includes(auction.status)) {
        addButton(actions, 'ปิดตอนนี้', async () => {
          const reason = window.prompt('ระบุเหตุผลการปิดประมูลก่อนเวลา (อย่างน้อย 10 ตัวอักษร)');
          if (reason) await performAction({ action: 'close', auction_id: auction.id, reason }, 'ปิดประมูลแล้ว');
        });
      }
      if (!['cancelled'].includes(auction.status)) {
        addButton(actions, 'ยกเลิก', async () => {
          const reason = window.prompt('ระบุเหตุผลยกเลิกรายการ (อย่างน้อย 10 ตัวอักษร)');
          if (reason) await performAction({ action: 'cancel', auction_id: auction.id, reason }, 'ยกเลิกรายการแล้ว');
        }, 'danger');
      }
      row.append(actions);
      refs.auctionRows.append(row);
    });
  }

  function renderRiskEvents(items) {
    refs.riskEvents.replaceChildren();
    if (!items.length) return emptyRow(refs.riskEvents, 'ไม่มีเหตุการณ์ที่รอตรวจสอบ', 6);
    items.forEach(event => {
      const row = document.createElement('tr');
      const subject = document.createElement('td');
      const level = document.createElement('span');
      level.className = 'auction-risk-level';
      level.textContent = `${riskLevelLabel(event.severity)} · +${event.points}`;
      const name = document.createElement('small');
      name.textContent = event.username;
      subject.append(level, name);
      row.append(subject);
      addCell(row, riskEventLabel(event.event_type), { small: event.auction_title || 'ไม่ผูกกับรายการ' });
      addCell(row, event.explanation);
      addCell(row, event.auction_title || '—');
      addCell(row, fmtDate(event.created_at));
      const decision = document.createElement('td');
      addButton(decision, 'ตรวจแล้ว', async () => {
        const note = window.prompt('บันทึกผลตรวจสอบ (อย่างน้อย 5 ตัวอักษร)');
        if (note) await performAction({ action: 'review_risk', event_id: event.id, decision_status: 'reviewed', decision: note }, 'บันทึกผลตรวจสอบแล้ว');
      });
      addButton(decision, 'ไม่พบปัญหา', async () => {
        const note = window.prompt('บันทึกเหตุผล dismiss (อย่างน้อย 5 ตัวอักษร)');
        if (note) await performAction({ action: 'review_risk', event_id: event.id, decision_status: 'dismissed', decision: note }, 'ปิดเหตุการณ์แล้ว');
      });
      row.append(decision);
      refs.riskEvents.append(row);
    });
  }

  function renderRiskAccounts(items) {
    refs.riskAccounts.replaceChildren();
    if (!items.length) return emptyRow(refs.riskAccounts, 'ไม่มีบัญชีความเสี่ยงสูง', 4);
    items.forEach(account => {
      const row = document.createElement('tr');
      addCell(row, account.username, { small: `บัญชี #${account.user_id}` });
      const score = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = 'auction-risk-level';
      badge.textContent = `${riskLevelLabel(account.risk_level)} · ${account.score}/100`;
      score.append(badge);
      row.append(score);
      const reasons = (account.reasons || []).map(reason => reason.explanation).join(' · ');
      addCell(row, reasons || 'ไม่มีเหตุผลที่สะสม');
      addCell(row, fmtDate(account.updated_at));
      refs.riskAccounts.append(row);
    });
  }

  function renderPayments(items) {
    refs.payments.replaceChildren();
    if (!items.length) return emptyRow(refs.payments, 'ยังไม่มีรายการชำระเงินของผู้ชนะ', 6);
    items.forEach(payment => {
      const row = document.createElement('tr');
      addCell(row, payment.auction_title, { small: `คำสั่งซื้อ #${payment.order_id || '—'} · ลำดับผู้ชนะ ${payment.offer_number}` });
      addCell(row, payment.username, { small: `สมาชิก #${payment.user_id}` });
      addCell(row, fmtMoney(payment.amount));
      addCell(row, statusLabel(payment.status));
      addCell(row, fmtDate(payment.payment_deadline));
      const action = document.createElement('td');
      if (payment.status === 'paid' && payment.fulfillment_status !== 'fulfilled') {
        addButton(action, 'บันทึกจัดส่ง', async () => {
          const content = window.prompt('ใส่ข้อมูลจัดส่งหรือรายละเอียดการส่งมอบ');
          if (content) await performAction({
            action: 'fulfill',
            auction_id: payment.auction_id,
            order_id: payment.order_id,
            content,
          }, 'บันทึกการจัดส่งแล้ว');
        });
      } else {
        action.textContent = payment.status === 'paid' ? 'จัดส่งแล้ว' : '—';
      }
      row.append(action);
      refs.payments.append(row);
    });
  }

  function renderComplaints(items) {
    refs.complaints.replaceChildren();
    if (!items.length) return emptyRow(refs.complaints, 'ไม่มีข้อร้องเรียนที่รอตรวจ', 4);
    items.forEach(complaint => {
      const row = document.createElement('tr');
      addCell(row, complaint.auction_title, { small: `ผู้ร้อง: ${complaint.username}` });
      addCell(row, complaint.reason);
      addCell(row, fmtDate(complaint.created_at));
      const action = document.createElement('td');
      addButton(action, 'แก้ไขแล้ว', async () => {
        const note = window.prompt('บันทึกการดำเนินการ (อย่างน้อย 5 ตัวอักษร)');
        if (note) await performAction({ action: 'review_complaint', complaint_id: complaint.id, decision: 'resolved', admin_note: note }, 'บันทึกการจัดการแล้ว');
      });
      addButton(action, 'ปฏิเสธ', async () => {
        const note = window.prompt('บันทึกเหตุผลปฏิเสธ (อย่างน้อย 5 ตัวอักษร)');
        if (note) await performAction({ action: 'review_complaint', complaint_id: complaint.id, decision: 'rejected', admin_note: note }, 'บันทึกผลแล้ว');
      });
      row.append(action);
      refs.complaints.append(row);
    });
  }

  function renderAudit(items) {
    refs.audit.replaceChildren();
    if (!items.length) return emptyRow(refs.audit, 'ยังไม่มีบันทึกการตรวจสอบ', 5);
    items.forEach(entry => {
      const row = document.createElement('tr');
      addCell(row, fmtDate(entry.created_at));
      addCell(row, entry.actor);
      addCell(row, entry.auction_id ? `#${entry.auction_id}` : '—');
      addCell(row, auditActionLabel(entry.action));
      const details = [entry.reason, JSON.stringify(entry.metadata || {})].filter(Boolean).join(' · ');
      addCell(row, details);
      refs.audit.append(row);
    });
  }

  function renderDashboard(data) {
    dashboard = data;
    renderSummary(data.summary || {});
    renderAuctions(data.auctions || []);
    renderRiskEvents(data.risk_events || []);
    renderRiskAccounts(data.risk_accounts || []);
    renderPayments(data.payments || []);
    renderComplaints(data.complaints || []);
    renderAudit(data.audit || []);
  }

  async function loadDashboard() {
    try {
      const response = await fetch('services/auctions/admin.php', { cache: 'no-store', credentials: 'same-origin' });
      const payload = await response.json();
      if (!response.ok || payload.status !== 'success') throw new Error(payload.message || 'โหลดข้อมูลไม่สำเร็จ');
      renderDashboard(payload);
      refs.error.hidden = true;
    } catch (reason) {
      refs.error.textContent = reason.message || 'ไม่สามารถโหลดข้อมูลประมูลได้';
      refs.error.hidden = false;
    }
  }

  async function performAction(values, successMessage) {
    try {
      const response = await fetch('services/auctions/admin.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        credentials: 'same-origin',
        body: new URLSearchParams({ ...values, csrf_token: config.csrfToken }),
      });
      const payload = await response.json();
      if (!response.ok || payload.status !== 'success') throw new Error(payload.message || 'ดำเนินการไม่สำเร็จ');
      showToast(payload.message || successMessage);
      await loadDashboard();
    } catch (reason) {
      showToast(reason.message || 'ดำเนินการไม่สำเร็จ');
    }
  }

  refs.form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(refs.form).entries());
    data.action = editingId ? 'update' : 'create';
    if (editingId) data.auction_id = String(editingId);
    data.featured = refs.form.elements.featured.checked ? '1' : '';
    ['starts_at', 'ends_at'].forEach(key => {
      const localValue = refs.form.elements[key].value;
      if (localValue) data[key] = new Date(localValue).toISOString();
    });
    refs.formSubmit.disabled = true;
    try {
      const response = await fetch('services/auctions/admin.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        credentials: 'same-origin',
        body: new URLSearchParams({ ...data, csrf_token: config.csrfToken }),
      });
      const payload = await response.json();
      if (!response.ok || payload.status !== 'success') throw new Error(payload.message || 'บันทึกไม่สำเร็จ');
      refs.formNotice.textContent = payload.message;
      refs.formNotice.hidden = false;
      showToast(payload.message);
      editingId = null;
      refs.form.reset();
      setDefaultTimes();
      await loadDashboard();
    } catch (reason) {
      refs.formNotice.textContent = reason.message || 'บันทึกไม่สำเร็จ';
      refs.formNotice.hidden = false;
    } finally {
      refs.formSubmit.disabled = false;
    }
  });

  document.getElementById('auction-create-new').addEventListener('click', () => openCreateForm());
  document.getElementById('auction-form-cancel').addEventListener('click', () => {
    refs.formBox.hidden = true;
    editingId = null;
  });
  document.querySelectorAll('.auction-admin-tabs [data-pane]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.auction-admin-tabs [data-pane]').forEach(item => item.classList.toggle('is-active', item === button));
    document.querySelectorAll('.auction-admin-pane').forEach(pane => pane.classList.toggle('is-active', pane.id === `pane-${button.dataset.pane}`));
  }));
  loadDashboard();
  window.setInterval(loadDashboard, 15000);
})();

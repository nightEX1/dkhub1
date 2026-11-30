(() => {
  const config = window.DKHUB_CHAT;
  const launcher = document.getElementById('chat-launcher');
  const widget = document.getElementById('chat-widget');
  if (!config || !launcher || !widget) return;

  const closeButton = document.getElementById('chat-close');
  const tabs = Array.from(widget.querySelectorAll('[data-chat-tab]'));
  const worldPane = document.getElementById('chat-world-pane');
  const inboxPane = document.getElementById('chat-inbox-pane');
  const worldMessages = document.getElementById('chat-world-messages');
  const directMessages = document.getElementById('chat-direct-messages');
  const worldForm = document.getElementById('chat-world-form');
  const directForm = document.getElementById('chat-direct-form');
  const worldInput = document.getElementById('chat-world-input');
  const directInput = document.getElementById('chat-direct-input');
  const worldLogin = document.getElementById('chat-world-login');
  const inboxLogin = document.getElementById('chat-inbox-login');
  const threadList = document.getElementById('chat-thread-list');
  const startForm = document.getElementById('chat-start-form');
  const directPane = document.getElementById('chat-direct-pane');
  const directName = document.getElementById('chat-direct-name');
  const directBack = document.getElementById('chat-direct-back');
  const feedback = document.getElementById('chat-feedback');
  const worldFeedback = document.getElementById('chat-world-feedback');
  let activeTab = 'world';
  let activeRecipient = null;
  let worldLastId = 0;
  let directLastId = 0;
  let worldLoaded = false;
  let pollTimer = null;
  let busy = false;

  const isLoggedIn = Number(config.userId) > 0;
  worldForm.hidden = !isLoggedIn;
  worldLogin.hidden = isLoggedIn;
  inboxLogin.hidden = isLoggedIn;
  startForm.hidden = !isLoggedIn;
  threadList.hidden = !isLoggedIn;

  async function request(url, options = {}) {
    const response = await fetch(url, { credentials: 'same-origin', ...options });
    const data = await response.json();
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'ไม่สามารถเชื่อมต่อแชทได้');
    }
    return data;
  }

  function setFeedback(message, target = feedback) {
    if (target) target.textContent = message || '';
  }

  function messageTime(value) {
    const date = new Date(String(value || '').replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit' }).format(date);
  }

  function appendMessages(container, messages, initial) {
    if (initial) {
      container.replaceChildren();
      container.dataset.lastId = '0';
    }
    if (!messages.length && initial) {
      const empty = document.createElement('p');
      empty.className = 'chat-empty';
      empty.textContent = 'ยังไม่มีข้อความ เริ่มทักทายกันได้เลย';
      container.append(empty);
      return;
    }

    const wasNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 70;
    const empty = container.querySelector('.chat-empty');
    if (empty) empty.remove();
    messages.forEach(message => {
      const row = document.createElement('article');
      const mine = Number(message.sender_id) === Number(config.userId);
      row.className = `chat-message${mine ? ' is-mine' : ''}`;
      const meta = document.createElement('div');
      meta.className = 'chat-message-meta';
      const sender = document.createElement('strong');
      sender.textContent = mine ? (config.username || 'คุณ') : (message.sender_name || 'สมาชิก');
      const time = document.createElement('time');
      time.className = 'chat-message-time';
      time.textContent = messageTime(message.created_at);
      meta.append(sender, time);
      const body = document.createElement('div');
      body.className = 'chat-message-body';
      body.textContent = message.message;
      row.append(meta, body);
      container.append(row);
      const id = Number(message.id) || 0;
      if (id > Number(container.dataset.lastId || 0)) container.dataset.lastId = String(id);
    });
    if (initial || wasNearBottom) container.scrollTop = container.scrollHeight;
  }

  async function loadWorld(initial = false) {
    const after = initial ? 0 : worldLastId;
    const data = await request(`services/chat.php?action=world&after_id=${after}`);
    appendMessages(worldMessages, data.messages || [], initial);
    worldLastId = Number(worldMessages.dataset.lastId || worldLastId);
    worldLoaded = true;
    setFeedback('', worldFeedback);
  }

  async function loadThreads() {
    if (!isLoggedIn) return;
    const data = await request('services/chat.php?action=threads');
    threadList.replaceChildren();
    if (!data.threads.length) {
      const empty = document.createElement('p');
      empty.className = 'chat-empty';
      empty.textContent = 'ยังไม่มีกล่องข้อความ เลือกชื่อสมาชิกด้านบนเพื่อเริ่มแชท';
      threadList.append(empty);
      return;
    }
    data.threads.forEach(thread => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chat-thread';
      button.addEventListener('click', () => openDirect(Number(thread.user_id), thread.username));
      const name = document.createElement('strong');
      name.textContent = thread.username;
      const preview = document.createElement('span');
      preview.textContent = thread.message;
      button.append(name, preview);
      threadList.append(button);
    });
  }

  async function loadDirect(initial = false) {
    if (!activeRecipient) return;
    const after = initial ? 0 : directLastId;
    const data = await request(`services/chat.php?action=direct&user_id=${encodeURIComponent(activeRecipient.id)}&after_id=${after}`);
    directName.textContent = data.username;
    appendMessages(directMessages, data.messages || [], initial);
    directLastId = Number(directMessages.dataset.lastId || directLastId);
  }

  async function openDirect(userId, username) {
    activeRecipient = { id: userId, username };
    directLastId = 0;
    directForm.hidden = userId === 0;
    directName.textContent = username;
    startForm.hidden = true;
    threadList.hidden = true;
    directPane.hidden = false;
    setFeedback('');
    try {
      await loadDirect(true);
      directInput.focus();
    } catch (error) {
      setFeedback(error.message);
    }
  }

  function selectTab(tab) {
    activeTab = tab;
    worldPane.hidden = tab !== 'world';
    inboxPane.hidden = tab !== 'inbox';
    tabs.forEach(button => {
      const selected = button.dataset.chatTab === tab;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-selected', String(selected));
    });
    if (tab === 'inbox' && isLoggedIn) loadThreads().catch(error => setFeedback(error.message));
    if (tab === 'world' && !worldLoaded) loadWorld(true).catch(error => setFeedback(error.message, worldFeedback));
  }

  async function sendMessage(form, input, recipientId, isWorld) {
    if (busy) return;
    const message = input.value.trim();
    if (!message) return;
    busy = true;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    setFeedback('');
    try {
      const body = new URLSearchParams({
        action: 'send',
        message,
        csrf_token: config.csrfToken
      });
      if (recipientId) body.set('recipient_id', String(recipientId));
      await request('services/chat.php', { method: 'POST', body });
      input.value = '';
      if (isWorld) await loadWorld(false);
      else {
        await loadDirect(false);
        await loadThreads();
      }
      input.focus();
    } catch (error) {
      setFeedback(error.message, isWorld ? worldFeedback : feedback);
    } finally {
      busy = false;
      button.disabled = false;
    }
  }

  launcher.addEventListener('click', () => {
    widget.hidden = !widget.hidden;
    launcher.setAttribute('aria-expanded', String(!widget.hidden));
    if (!widget.hidden) {
      if (activeTab === 'world' && !worldLoaded) loadWorld(true).catch(error => setFeedback(error.message, worldFeedback));
      if (activeTab === 'inbox' && isLoggedIn) loadThreads().catch(error => setFeedback(error.message));
      if (!pollTimer) pollTimer = window.setInterval(poll, 3500);
    } else if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  });

  closeButton.addEventListener('click', () => {
    widget.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = null;
    launcher.focus();
  });

  tabs.forEach(button => button.addEventListener('click', () => selectTab(button.dataset.chatTab)));
  worldForm.addEventListener('submit', event => {
    event.preventDefault();
    sendMessage(worldForm, worldInput, 0, true);
  });
  directForm.addEventListener('submit', event => {
    event.preventDefault();
    sendMessage(directForm, directInput, activeRecipient && activeRecipient.id, false);
  });
  startForm.addEventListener('submit', async event => {
    event.preventDefault();
    const username = document.getElementById('chat-recipient').value.trim();
    if (!username) return;
    const button = startForm.querySelector('button[type="submit"]');
    button.disabled = true;
    setFeedback('');
    try {
      const data = await request(`services/chat.php?action=find&username=${encodeURIComponent(username)}`);
      await openDirect(Number(data.user.id), data.user.username);
      document.getElementById('chat-recipient').value = '';
    } catch (error) {
      setFeedback(error.message);
    } finally {
      button.disabled = false;
    }
  });
  directBack.addEventListener('click', () => {
    activeRecipient = null;
    directPane.hidden = true;
    startForm.hidden = false;
    threadList.hidden = false;
    setFeedback('');
    loadThreads().catch(error => setFeedback(error.message));
  });

  async function poll() {
    if (widget.hidden) return;
    if (busy) return;
    try {
      if (activeTab === 'world') await loadWorld(false);
      else if (activeRecipient) {
        await loadDirect(false);
        await loadThreads();
      } else {
        await loadThreads();
      }
    } catch (error) {
      setFeedback(error.message, activeTab === 'world' ? worldFeedback : feedback);
    }
  }
})();

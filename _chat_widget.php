<?php
if (session_status() !== PHP_SESSION_ACTIVE) session_start();
require_once __DIR__ . '/db.php';
if (empty($_SESSION['auth_csrf_token']) || !is_string($_SESSION['auth_csrf_token'])) {
    $_SESSION['auth_csrf_token'] = bin2hex(random_bytes(32));
}
$chatWidgetConfig = [
    'userId' => (int)($_SESSION['user_id'] ?? 0),
    'username' => (string)($_SESSION['username'] ?? ''),
    'csrfToken' => $_SESSION['auth_csrf_token'],
];
?>
<link rel="stylesheet" href="chat-widget.css">
<script>window.DKHUB_CHAT = <?= json_encode($chatWidgetConfig, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) ?>;</script>
<script src="chat-widget.js" defer></script>
<button class="chat-launcher" id="chat-launcher" type="button" aria-label="เปิดแชทโลก" aria-expanded="false" aria-controls="chat-widget">
  <span aria-hidden="true">🌐</span>
  <span class="chat-launcher-label">แชทโลก</span>
</button>
<section class="chat-widget" id="chat-widget" aria-label="แชท DKHUB Studio" hidden>
  <header class="chat-widget-header">
    <div>
      <strong><span aria-hidden="true">🌐</span> แชท DKHUB</strong>
      <span class="chat-widget-status">พื้นที่พูดคุยของสมาชิก</span>
    </div>
    <button class="chat-widget-close" id="chat-close" type="button" aria-label="ปิดแชท">×</button>
  </header>
  <nav class="chat-widget-tabs" role="tablist" aria-label="เลือกกล่องแชท">
    <button type="button" class="is-active" data-chat-tab="world" role="tab" aria-selected="true">🌐 แชทโลก</button>
    <button type="button" data-chat-tab="inbox" role="tab" aria-selected="false">✉ กล่องข้อความ</button>
  </nav>
  <div class="chat-widget-content">
    <section class="chat-pane" id="chat-world-pane" role="tabpanel">
      <div class="chat-messages" id="chat-world-messages" role="log" aria-live="polite" aria-label="ข้อความในแชทโลก"></div>
      <p class="chat-feedback" id="chat-world-feedback" role="status" aria-live="polite"></p>
      <div class="chat-login-note" id="chat-world-login" hidden>
        <span>เข้าสู่ระบบเพื่อร่วมพูดคุย</span><a href="login.php">เข้าสู่ระบบ ↗</a>
      </div>
      <form class="chat-compose" id="chat-world-form">
        <label class="chat-visually-hidden" for="chat-world-input">พิมพ์ข้อความในแชทโลก</label>
        <input id="chat-world-input" name="message" maxlength="500" autocomplete="off" placeholder="พิมพ์ข้อความ..." required>
        <button type="submit" aria-label="ส่งข้อความในแชทโลก">ส่ง</button>
      </form>
    </section>
    <section class="chat-pane" id="chat-inbox-pane" role="tabpanel" hidden>
      <div class="chat-inbox-start">
        <form id="chat-start-form">
          <label for="chat-recipient">เริ่มข้อความส่วนตัว</label>
          <div>
            <input id="chat-recipient" name="username" maxlength="80" autocomplete="off" placeholder="ชื่อสมาชิก" required>
            <button type="submit">เริ่มแชท</button>
          </div>
        </form>
      </div>
      <div class="chat-thread-list" id="chat-thread-list" aria-label="กล่องข้อความ"></div>
      <section class="chat-direct-pane" id="chat-direct-pane" hidden>
        <div class="chat-direct-heading">
          <button type="button" id="chat-direct-back" aria-label="กลับไปยังกล่องข้อความ">‹</button>
          <strong id="chat-direct-name"></strong>
        </div>
        <div class="chat-messages" id="chat-direct-messages" role="log" aria-live="polite" aria-label="ข้อความส่วนตัว"></div>
        <form class="chat-compose" id="chat-direct-form">
          <label class="chat-visually-hidden" for="chat-direct-input">พิมพ์ข้อความส่วนตัว</label>
          <input id="chat-direct-input" name="message" maxlength="500" autocomplete="off" placeholder="พิมพ์ข้อความ..." required>
          <button type="submit" aria-label="ส่งข้อความส่วนตัว">ส่ง</button>
        </form>
      </section>
      <div class="chat-login-note" id="chat-inbox-login" hidden>
        <span>เข้าสู่ระบบเพื่อใช้กล่องข้อความ</span><a href="login.php">เข้าสู่ระบบ ↗</a>
      </div>
      <p class="chat-feedback" id="chat-feedback" role="status" aria-live="polite"></p>
    </section>
  </div>
</section>

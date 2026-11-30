<?php
session_start();
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_settings.php';

$adminId = (int)($_SESSION['user_id'] ?? 0);
$currentAdmin = $adminId > 0 ? null : null;
foreach (json_read('users.json') as $user) {
    if ((int)($user['id'] ?? 0) === $adminId) {
        $currentAdmin = $user;
        break;
    }
}
if (!$currentAdmin || (int)($currentAdmin['role'] ?? 0) !== 1) {
    http_response_code($adminId > 0 ? 403 : 401);
    if ($adminId <= 0) {
        header('Location: login.php?redirect=admin_auctions.php');
        exit;
    }
    echo 'ไม่มีสิทธิ์จัดการระบบประมูล';
    exit;
}
if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}
$adminAuctionConfig = ['csrfToken' => $_SESSION['csrf_token']];
?>
<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#090909">
  <title>จัดการประมูล — DKHUB Studio</title>
  <link rel="icon" href="<?= $siteLogo ?>">
  <link rel="stylesheet" href="services/vendor/fonts.css">
  <link rel="stylesheet" href="auction.css">
  <script>window.AUCTION_ADMIN = <?= json_encode($adminAuctionConfig, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;</script>
  <script src="auction-admin.js" defer></script>
</head>
<body class="auction-site auction-admin-page">
  <header class="auction-header">
    <a class="auction-brand" href="home.php">
      <img src="<?= $siteLogo ?>" alt="">
      <span>ระบบประมูล · ผู้ดูแล</span>
    </a>
    <nav aria-label="เมนูผู้ดูแล">
      <a href="admin.php">แผงควบคุมร้าน</a>
      <a href="home.php#auctions">ดูหน้าประมูล</a>
      <a href="logout.php">ออกจากระบบ</a>
    </nav>
  </header>

  <main class="auction-admin-shell">
    <div class="auction-admin-title">
      <div><h1>จัดการประมูล</h1><p>ประวัติราคาเสนอแก้ไขไม่ได้ · คะแนนความเสี่ยงใช้ช่วยตรวจสอบและไม่มีการแบนอัตโนมัติ</p></div>
      <button type="button" class="auction-primary-btn" id="auction-create-new">สร้างรายการประมูล</button>
    </div>

    <div class="auction-admin-kpis" id="auction-admin-kpis">
      <div class="auction-admin-kpi"><span>กำลังประมูล</span><strong>—</strong></div>
      <div class="auction-admin-kpi"><span>กำลังจะเริ่ม</span><strong>—</strong></div>
      <div class="auction-admin-kpi"><span>ความเสี่ยงรอตรวจ</span><strong>—</strong></div>
      <div class="auction-admin-kpi"><span>บัญชีความเสี่ยงสูง</span><strong>—</strong></div>
      <div class="auction-admin-kpi"><span>การเสนอราคาที่ถูกปฏิเสธ</span><strong>—</strong></div>
      <div class="auction-admin-kpi"><span>คำขอเสนอราคาซ้ำ</span><strong>—</strong></div>
    </div>

    <nav class="auction-admin-tabs" role="tablist" aria-label="ส่วนจัดการประมูล">
      <button type="button" class="is-active" data-pane="auctions">รายการประมูล</button>
      <button type="button" data-pane="security">ตรวจสอบความปลอดภัย</button>
      <button type="button" data-pane="payments">ผู้ชนะ / การจัดส่ง</button>
      <button type="button" data-pane="complaints">ข้อร้องเรียน</button>
      <button type="button" data-pane="audit">บันทึกการตรวจสอบ</button>
    </nav>

    <section class="auction-admin-pane is-active" id="pane-auctions">
      <div class="auction-admin-box" id="auction-form-box" hidden>
        <h2 id="auction-form-title">สร้างรายการประมูล</h2>
        <form class="auction-admin-form" id="auction-admin-form">
          <label>ชื่อสินค้า<input name="title" maxlength="180" required></label>
          <label>หมวดหมู่<input name="category" maxlength="100"></label>
          <label class="wide">คำอธิบายสินค้า<textarea name="description" maxlength="10000" required></textarea></label>
          <label class="wide">URL รูปภาพ (assets/, uploads/ หรือ https)<input name="image_url" maxlength="2048"></label>
          <label>ราคาเริ่มต้น (บาท)<input name="starting_price" type="number" min="0.01" step="0.01" value="100.00" required></label>
          <label>เพิ่มขั้นต่ำ (บาท)<input name="min_increment" type="number" min="0.01" step="0.01" value="10.00" required></label>
          <label>เริ่มเวลา (ตามเขตเวลาของเครื่อง)<input name="starts_at" type="datetime-local" required></label>
          <label>สิ้นสุดเวลา<input name="ends_at" type="datetime-local" required></label>
          <label>ป้องกันการเสนอราคาช่วงท้าย (วินาที)<input name="anti_snipe_window_seconds" type="number" min="0" max="900" value="120" required></label>
          <label>เวลาขยายเมื่อมีราคาเสนอ (วินาที)<input name="anti_snipe_extension_seconds" type="number" min="0" max="900" value="120" required></label>
          <label>ขยายได้สูงสุด (ครั้ง)<input name="anti_snipe_max_extensions" type="number" min="0" max="50" value="10" required></label>
          <label>เวลาชำระเงิน (ชั่วโมง)<input name="payment_hours" type="number" min="1" max="168" value="24" required></label>
          <label>หากผู้ชนะไม่ชำระ
            <select name="nonpayment_action">
              <option value="close_unsold">ปิดรายการและส่งให้ผู้ดูแลตรวจ</option>
              <option value="offer_next">เสนอให้ผู้เสนอราคาลำดับถัดไป (ชำระตามราคาสูงสุดที่ตนเสนอ)</option>
            </select>
          </label>
          <label class="check-field"><input name="featured" type="checkbox" value="1"> แสดงเป็นรายการแนะนำ</label>
          <label class="wide">เงื่อนไขที่ประกาศก่อนเริ่ม<textarea name="terms" maxlength="5000" required>ผู้ชนะต้องชำระด้วยกระเป๋าเงินภายในเวลาที่กำหนด หากไม่ชำระจะดำเนินการตามตัวเลือกด้านบน ประวัติราคาเสนอจะถูกเก็บไว้ตรวจสอบ</textarea></label>
          <div class="auction-admin-form-actions">
            <button type="submit" id="auction-form-submit">สร้างรายการ</button>
            <button type="button" id="auction-form-cancel">ยกเลิก</button>
          </div>
        </form>
        <div class="auction-admin-notice" id="auction-admin-notice" role="status" hidden></div>
      </div>
      <div class="auction-admin-box">
        <h2>รายการประมูล</h2>
        <div class="auction-admin-table-wrap"><table class="auction-admin-table">
          <thead><tr><th>รายการ</th><th>สถานะ</th><th>ราคา</th><th>ราคาเสนอ / ผู้เข้าร่วม</th><th>กำหนดเวลา</th><th>การจัดการ</th></tr></thead>
          <tbody id="admin-auction-list"><tr><td colspan="6">กำลังโหลด...</td></tr></tbody>
        </table></div>
      </div>
    </section>

    <section class="auction-admin-pane" id="pane-security">
      <div class="auction-admin-box"><h2>กิจกรรมเสี่ยงที่รอตรวจสอบ</h2><div class="auction-admin-table-wrap"><table class="auction-admin-table"><thead><tr><th>ระดับ / บัญชี</th><th>เหตุการณ์</th><th>เหตุผล</th><th>ประมูล</th><th>เวลา</th><th>ผลตรวจ</th></tr></thead><tbody id="admin-risk-events"></tbody></table></div></div>
      <div class="auction-admin-box"><h2>บัญชีคะแนนความเสี่ยงสูง</h2><div class="auction-admin-table-wrap"><table class="auction-admin-table"><thead><tr><th>บัญชี</th><th>คะแนนความเสี่ยง</th><th>เหตุผลที่สะสม</th><th>ปรับปรุงล่าสุด</th></tr></thead><tbody id="admin-risk-accounts"></tbody></table></div></div>
    </section>

    <section class="auction-admin-pane" id="pane-payments">
      <div class="auction-admin-box"><h2>สถานะชำระเงิน / จัดส่ง</h2><div class="auction-admin-table-wrap"><table class="auction-admin-table"><thead><tr><th>รายการ</th><th>ผู้ชนะ</th><th>ราคา</th><th>สถานะ</th><th>กำหนดชำระ</th><th>การจัดส่ง</th></tr></thead><tbody id="admin-auction-payments"></tbody></table></div></div>
    </section>

    <section class="auction-admin-pane" id="pane-complaints">
      <div class="auction-admin-box"><h2>ข้อร้องเรียนที่รอตรวจ</h2><div class="auction-admin-table-wrap"><table class="auction-admin-table"><thead><tr><th>รายการ / ผู้ร้อง</th><th>เหตุผล</th><th>วันที่</th><th>การตัดสิน</th></tr></thead><tbody id="admin-auction-complaints"></tbody></table></div></div>
    </section>

    <section class="auction-admin-pane" id="pane-audit">
      <div class="auction-admin-box"><h2>บันทึกการตรวจสอบ (อ่านอย่างเดียว)</h2><div class="auction-admin-table-wrap"><table class="auction-admin-table"><thead><tr><th>เวลา</th><th>ผู้ดำเนินการ</th><th>รายการ</th><th>การกระทำ</th><th>เหตุผล / ข้อมูล</th></tr></thead><tbody id="admin-auction-audit"></tbody></table></div></div>
    </section>
    <div class="auction-error" id="auction-admin-error" role="status" hidden></div>
  </main>
  <div class="auction-toast" id="auction-admin-toast" role="status" aria-live="polite" hidden></div>
</body>
</html>

<?php
session_start();
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_settings.php';
require_once __DIR__ . '/lib/extras.php';
require_once __DIR__ . '/lib/feature_updates.php';

dkhub_feature_updates_state();
dkhub_feature_updates_ensure_initial_notice();
$categories = json_read('categories.json');
$products = array_values(array_filter(
    json_read('products.json'),
    static fn($product) => $product['active'] ?? true
));
$users = json_read('users.json');
$currentUser = null;

if (isset($_SESSION['user_id'])) {
    foreach ($users as $user) {
        if ((int)($user['id'] ?? 0) === (int)$_SESSION['user_id']) {
            $currentUser = $user;
            break;
        }
    }
}

$isAdmin = $currentUser && (int)($currentUser['role'] ?? 0) === 1;
$siteName = $siteName ?: 'DKHUB Studio';
$siteLogo = $siteLogo ?: 'assets/dkhub-studio-logo.png';
$requestedAuctionId = filter_var($_GET['auction'] ?? null, FILTER_VALIDATE_INT);
$requestedAuctionId = $requestedAuctionId && $requestedAuctionId > 0 ? (int)$requestedAuctionId : 0;
if (empty($_SESSION['auth_csrf_token']) || !is_string($_SESSION['auth_csrf_token'])) {
    $_SESSION['auth_csrf_token'] = bin2hex(random_bytes(32));
}
$auctionHomeConfig = [
    'loggedIn' => isset($_SESSION['user_id']),
    'csrfToken' => $_SESSION['auth_csrf_token'],
    'auctionId' => $requestedAuctionId,
];
$categoryNames = [];
foreach ($categories as $category) {
    $categoryNames[(int)($category['id'] ?? 0)] = (string)($category['name'] ?? '');
}

$recommendationPositions = array_flip(recom_ids());
$originalPositions = [];
foreach ($products as $index => $product) {
    $originalPositions[(int)($product['id'] ?? 0)] = $index;
}
usort($products, static function ($left, $right) use ($recommendationPositions, $originalPositions) {
    $leftId = (int)($left['id'] ?? 0);
    $rightId = (int)($right['id'] ?? 0);
    $leftRecommendation = $recommendationPositions[$leftId] ?? null;
    $rightRecommendation = $recommendationPositions[$rightId] ?? null;
    if ($leftRecommendation !== null && $rightRecommendation !== null) {
        return $leftRecommendation <=> $rightRecommendation;
    }
    if ($leftRecommendation !== null) return -1;
    if ($rightRecommendation !== null) return 1;

    $featuredComparison = !empty($right['featured']) <=> !empty($left['featured']);
    if ($featuredComparison !== 0) return $featuredComparison;
    return ($originalPositions[$leftId] ?? 0) <=> ($originalPositions[$rightId] ?? 0);
});

function dkhub_escape($value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}
?>
<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#090909">
  <meta name="description" content="<?= dkhub_escape($shopInfo) ?>">
  <title><?= dkhub_escape($siteName) ?> — Your Digital Playground</title>
  <link rel="icon" href="<?= dkhub_escape($siteLogo) ?>">
  <link rel="stylesheet" href="styles.css">
  <script>window.AUCTION_CENTER = <?= json_encode($auctionHomeConfig, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) ?>; window.AUCTION_DETAIL = window.AUCTION_CENTER;</script>
  <script src="script.js" defer></script>
  <script src="auction-center.js" defer></script>
  <script src="auction-detail.js" defer></script>
</head>
<body>
  <?php if ($announcement !== ''): ?>
  <div class="announcement">
    <span class="announcement-dot" aria-hidden="true"></span>
    <p><?= dkhub_escape($announcement) ?></p>
    <a href="#services"><?= dkhub_site_text('announcement_cta') ?> <span aria-hidden="true">↗</span></a>
  </div>
  <?php endif; ?>

  <header class="site-header">
    <div class="container header-content">
      <a class="brand" href="home.php" aria-label="<?= $siteName ?> <?= dkhub_site_text('nav_home') ?>">
        <img src="<?= dkhub_escape($siteLogo) ?>" alt="" class="brand-logo">
        <span class="brand-copy"><strong><?= $siteName ?></strong><small><?= dkhub_site_text('brand_tagline') ?></small></span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="เปิดเมนู">
        <span></span><span></span>
      </button>
      <nav class="primary-nav" id="primary-nav" aria-label="เมนูหลัก">
        <a class="nav-link active" href="home.php"><?= dkhub_site_text('nav_home') ?></a>
        <a class="nav-link" href="shop.php"><?= dkhub_site_text('nav_shop') ?></a>
        <a class="nav-link" href="#auctions"><?= dkhub_site_text('nav_auction') ?></a>
        <a class="nav-link" href="angpao.php"><?= dkhub_site_text('nav_topup') ?></a>
        <a class="nav-link" href="history.php"><?= dkhub_site_text('nav_history') ?></a>
        <a class="nav-link" href="contact.php"><?= dkhub_site_text('nav_contact') ?></a>
        <?php if ($isAdmin): ?>
          <a class="nav-cta" href="admin.php"><?= dkhub_site_text('nav_admin') ?> <span aria-hidden="true">↗</span></a>
        <?php elseif ($currentUser): ?>
          <a class="nav-cta" href="profile.php"><?= dkhub_escape($currentUser['username'] ?? 'บัญชีของฉัน') ?> <span aria-hidden="true">↗</span></a>
        <?php else: ?>
          <a class="nav-cta" href="login.php?tab=register"><?= dkhub_site_text('nav_register') ?> / <?= dkhub_site_text('nav_login') ?> <span aria-hidden="true">↗</span></a>
        <?php endif; ?>
      </nav>
    </div>
  </header>

  <main id="home">
    <section class="ticker" aria-label="หมวดหมู่สินค้า">
      <div class="ticker-track">
        <span><?= dkhub_site_text('ticker_games') ?></span><i>✦</i><span><?= dkhub_site_text('ticker_gift_cards') ?></span><i>✦</i><span><?= dkhub_site_text('ticker_digital_items') ?></span><i>✦</i><span><?= dkhub_site_text('ticker_services') ?></span><i>✦</i>
        <span><?= dkhub_site_text('ticker_games') ?></span><i>✦</i><span><?= dkhub_site_text('ticker_gift_cards') ?></span><i>✦</i><span><?= dkhub_site_text('ticker_digital_items') ?></span><i>✦</i><span><?= dkhub_site_text('ticker_services') ?></span><i>✦</i>
      </div>
    </section>

    <section class="services section-space" id="services">
      <div class="container">
        <div class="section-heading">
          <div>
            <div class="eyebrow"><span class="eyebrow-line"></span> <?= dkhub_site_text('home_services_eyebrow') ?></div>
            <h2><?= dkhub_site_text('home_services_title') ?><span>.</span></h2>
            <p class="section-description"><?= dkhub_site_text('home_services_description') ?></p>
          </div>
          <a class="text-link" href="shop.php"><?= dkhub_site_text('home_services_link') ?> <span aria-hidden="true">↗</span></a>
        </div>

        <div class="service-toolbar">
          <div class="filter-list" role="group" aria-label="กรองสินค้าตามหมวดหมู่">
            <button class="filter-button selected" type="button" data-filter="all" aria-pressed="true">ทั้งหมด</button>
            <?php foreach ($categories as $category): ?>
              <button class="filter-button" type="button" data-filter="<?= (int)($category['id'] ?? 0) ?>" aria-pressed="false"><?= dkhub_escape($category['name'] ?? '') ?></button>
            <?php endforeach; ?>
          </div>
          <label class="search-box">
            <span class="search-icon" aria-hidden="true"></span>
            <span class="visually-hidden">ค้นหาสินค้า</span>
            <input id="service-search" type="search" placeholder="ค้นหาสินค้า..." autocomplete="off">
            <kbd>/</kbd>
          </label>
        </div>

        <div class="service-grid" id="service-grid">
          <?php foreach ($products as $index => $product): ?>
            <?php
              $categoryId = (int)($product['category_id'] ?? 0);
              $productName = (string)($product['name'] ?? '');
              $categoryName = $categoryNames[$categoryId] ?? '';
              $image = trim((string)($product['image_url'] ?? ''));
              if ($image === '') $image = 'assets/icons/store.png';
              $stock = max(0, (int)($product['stock'] ?? 0));
              $searchText = trim($productName . ' ' . $categoryName . ' ' . (string)($product['description'] ?? ''));
            ?>
            <article class="service-card" data-category="<?= $categoryId ?>" data-search="<?= dkhub_escape($searchText) ?>">
              <div class="card-topline"><span><?= str_pad((string)($index + 1), 2, '0', STR_PAD_LEFT) ?></span><span class="card-arrow" aria-hidden="true">↗</span></div>
              <div class="service-icon"><img src="<?= dkhub_escape($image) ?>" alt=""></div>
              <h3><?= dkhub_escape($productName) ?></h3>
              <p><?= dkhub_escape($product['description'] ?? '') ?></p>
              <div class="product-meta">
                <strong>฿<?= number_format((float)($product['price'] ?? 0), 2) ?></strong>
                <span><?= $stock > 0 ? 'คงเหลือ ' . number_format($stock) : 'สินค้าหมด' ?></span>
              </div>
              <a href="product.php?id=<?= (int)($product['id'] ?? 0) ?>" class="card-link">ดูรายละเอียด <span aria-hidden="true">→</span></a>
            </article>
          <?php endforeach; ?>
        </div>
        <?php if (empty($products)): ?>
          <div class="catalog-empty">
            <span class="note-mark" aria-hidden="true">✦</span>
            <h3>กำลังเตรียมสินค้า</h3>
            <p>รายการสินค้าจะแสดงที่นี่เมื่อร้านเพิ่มสินค้าในระบบ</p>
            <?php if ($isAdmin): ?><a class="button button-primary" href="admin.php">เพิ่มสินค้าในหลังบ้าน <span aria-hidden="true">↗</span></a><?php endif; ?>
          </div>
        <?php endif; ?>
        <p class="empty-state" id="empty-state" hidden>ไม่พบสินค้าที่ตรงกับคำค้น ลองค้นหาด้วยคำอื่นได้เลย</p>
      </div>
    </section>

    <section class="home-auctions section-space" id="auctions" aria-labelledby="home-auctions-title">
      <div class="container">
        <div class="section-heading">
          <div>
            <div class="eyebrow"><span class="eyebrow-line"></span> ตลาดประมูล</div>
            <h2 id="home-auctions-title">ร่วมประมูลสินค้า<span>.</span></h2>
            <p class="section-description">ติดตามราคาแบบสด ดูประวัติการเสนอราคา และร่วมประมูลได้จากหน้าเดียว</p>
          </div>
          <span class="home-auction-live"><span aria-hidden="true"></span> ตรวจสอบราคาจากเซิร์ฟเวอร์</span>
        </div>

        <div class="home-auction-featured">
          <div class="home-auction-subheading">
            <h3>รายการแนะนำ</h3>
            <span>คัดสรรโดยร้าน</span>
          </div>
          <div class="auction-card-grid home-auction-grid" id="featured-grid">
            <div class="auction-loading">กำลังโหลดรายการแนะนำ...</div>
          </div>
        </div>

        <div class="home-auction-toolbar">
          <div class="auction-filter-bar" role="group" aria-label="กรองรายการประมูล">
            <button type="button" class="is-active" data-filter="all">ทั้งหมด</button>
            <button type="button" data-filter="live">กำลังประมูล</button>
            <button type="button" data-filter="ending">ใกล้หมดเวลา</button>
            <button type="button" data-filter="upcoming">เร็ว ๆ นี้</button>
            <button type="button" data-filter="completed">สิ้นสุดแล้ว</button>
          </div>
          <label class="home-auction-search">
            <span class="visually-hidden">ค้นหาการประมูล</span>
            <input id="auction-search-input" type="search" placeholder="ค้นหาสินค้าประมูล..." maxlength="100">
            <span aria-hidden="true">⌕</span>
          </label>
        </div>
        <p class="auction-result-summary" id="auction-result-summary" aria-live="polite"></p>
        <div class="auction-card-grid home-auction-grid" id="auction-grid">
          <div class="auction-loading">กำลังโหลดรายการประมูล...</div>
        </div>
        <div class="auction-empty" id="auction-empty" hidden>
          <span aria-hidden="true">◇</span>
          <strong>ยังไม่มีรายการในหมวดนี้</strong>
          <p>เมื่อร้านเปิดประมูล สินค้าจะปรากฏที่นี่โดยอัตโนมัติ</p>
        </div>
        <div class="auction-error" id="auction-error" role="status" hidden></div>
      </div>
    </section>

    <section class="how-section section-space" id="how-it-works">
      <div class="container how-layout">
        <div class="how-intro">
          <div class="eyebrow"><span class="eyebrow-line"></span> <?= dkhub_site_text('home_how_eyebrow') ?></div>
          <h2><?= dkhub_site_text('home_how_title_first') ?><br><span><?= dkhub_site_text('home_how_title_second') ?></span></h2>
          <p><?= dkhub_site_text('home_how_description') ?></p>
          <a class="button button-primary" href="shop.php"><?= dkhub_site_text('home_how_link') ?> <span aria-hidden="true">↗</span></a>
        </div>
        <div class="steps">
          <article class="step"><span class="step-number">01</span><div><h3><?= dkhub_site_text('home_step_1_title') ?></h3><p><?= dkhub_site_text('home_step_1_description') ?></p></div><span class="step-symbol" aria-hidden="true">◎</span></article>
          <article class="step"><span class="step-number">02</span><div><h3><?= dkhub_site_text('home_step_2_title') ?></h3><p><?= dkhub_site_text('home_step_2_description') ?></p></div><span class="step-symbol" aria-hidden="true">฿</span></article>
          <article class="step"><span class="step-number">03</span><div><h3><?= dkhub_site_text('home_step_3_title') ?></h3><p><?= dkhub_site_text('home_step_3_description') ?></p></div><span class="step-symbol" aria-hidden="true">↗</span></article>
        </div>
      </div>
    </section>

    <section class="about-section section-space" id="about">
      <div class="container about-panel">
        <div class="about-mark"><img src="<?= dkhub_escape($siteLogo) ?>" alt="<?= $siteName ?>"></div>
        <div class="about-copy">
          <div class="eyebrow"><span class="eyebrow-line"></span> <?= dkhub_site_text('home_about_eyebrow') ?></div>
          <h2><?= dkhub_site_text('home_about_title_first') ?><br><span><?= dkhub_site_text('home_about_title_second') ?></span></h2>
          <p><?= dkhub_escape($shopInfo ?: 'พื้นที่สำหรับค้นหาสินค้าและบริการดิจิทัล ออกแบบให้เลือกดูได้สะดวก เข้าใจง่าย และเป็นสไตล์ของคุณ') ?></p>
          <a class="text-link" href="contact.php"><?= dkhub_site_text('home_about_link') ?> <span aria-hidden="true">↗</span></a>
        </div>
        <a class="about-link" href="#home" aria-label="กลับไปด้านบน">↑</a>
      </div>
    </section>
  </main>

  <div class="home-auction-modal" id="auction-detail-modal" hidden>
    <button class="home-auction-backdrop" type="button" data-auction-close aria-label="ปิดรายละเอียดการประมูล"></button>
    <section class="home-auction-dialog" id="auction-detail" role="dialog" aria-modal="true" aria-labelledby="auction-title" aria-live="polite">
      <header class="home-auction-dialog-header">
        <div><span class="eyebrow"><span class="eyebrow-line"></span> รายละเอียดการประมูล</span><span id="auction-category" class="home-auction-dialog-category">กำลังโหลด...</span></div>
        <button type="button" id="auction-detail-close" class="home-auction-close" aria-label="ปิดหน้าต่าง">×</button>
      </header>
      <div class="home-auction-dialog-content">
        <section class="auction-detail-head">
          <div>
            <div class="auction-detail-status" id="auction-status">กำลังโหลด...</div>
            <h2 id="auction-title">กำลังโหลดรายการประมูล...</h2>
            <p id="auction-description"></p>
          </div>
          <div class="auction-detail-photo" id="auction-photo" hidden><img id="auction-image" alt=""></div>
        </section>

        <div class="home-auction-detail-layout">
          <div class="home-auction-chart-column">
            <section class="home-auction-panel auction-chart-panel">
              <div class="auction-chart-head">
                <div><span class="home-auction-overline">กราฟจากประวัติราคาเสนอจริง</span><h3>ความเคลื่อนไหวของราคา</h3></div>
                <div class="auction-timeframes" role="group" aria-label="เลือกช่วงเวลา">
                  <button type="button" data-timeframe="1m" class="is-active">1M</button>
                  <button type="button" data-timeframe="5m">5M</button>
                  <button type="button" data-timeframe="15m">15M</button>
                  <button type="button" data-timeframe="1h">1H</button>
                  <button type="button" data-timeframe="4h">4H</button>
                  <button type="button" data-timeframe="1d">1D</button>
                </div>
              </div>
              <div class="auction-candle-readout" id="auction-candle-readout"></div>
              <div class="auction-chart-wrap">
                <canvas id="auction-candles" role="img" aria-label="กราฟแท่งเทียนจากราคาเสนอจริง"></canvas>
                <div class="auction-chart-tooltip" id="auction-chart-tooltip" role="tooltip"></div>
              </div>
              <div class="auction-chart-note">
                <span>แท่งเทียนคำนวณจากราคาเสนอจริง · ไม่เติมข้อมูลในช่วงที่ไม่มีราคาเสนอ</span>
                <span class="auction-zoom" aria-label="ควบคุมการซูม"><button type="button" id="auction-zoom-out" aria-label="ซูมออก">−</button><button type="button" id="auction-zoom-in" aria-label="ซูมเข้า">+</button></span>
              </div>
            </section>
            <section class="home-auction-panel auction-bids-panel">
              <h3>ประวัติการเสนอราคา</h3>
              <div class="auction-bid-table-wrap">
                <table class="auction-bid-table">
                  <thead><tr><th>ลำดับ</th><th>รหัสรายการ</th><th>ผู้เสนอราคา</th><th>เวลา</th><th>สถานะ</th><th>ราคา</th></tr></thead>
                  <tbody id="auction-bid-history"><tr><td class="auction-no-bids" colspan="6">กำลังโหลดประวัติ...</td></tr></tbody>
                </table>
              </div>
            </section>
          </div>

          <aside class="home-auction-side">
            <section class="home-auction-panel auction-bid-panel">
              <div class="auction-current-label">ราคาสูงสุดปัจจุบัน</div>
              <div class="auction-current-price-large" id="auction-current-price">฿—</div>
              <div class="auction-leader"><span>ผู้เสนอราคาสูงสุด</span><strong id="auction-leader">ยังไม่มีผู้เสนอราคา</strong></div>
              <div class="auction-countdown-box"><span id="auction-countdown-label">เวลาที่เหลือ</span><strong id="auction-countdown">—</strong></div>
              <form class="auction-bid-form" id="auction-bid-form">
                <label for="auction-bid-amount">ราคาเสนอ (เพิ่มขั้นต่ำ <span id="auction-min-increment">—</span>)</label>
                <input id="auction-bid-amount" name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required>
                <button type="submit" class="auction-primary-btn" id="auction-bid-submit">เสนอราคา</button>
                <p class="auction-bid-hint" id="auction-bid-hint">ราคาและเวลาตรวจสอบโดยเซิร์ฟเวอร์ ระบบจะไม่หักเงินจนกว่าจะชนะและชำระ</p>
              </form>
              <div class="auction-action-row">
                <button type="button" class="auction-secondary-btn" id="auction-watch" hidden>ติดตามรายการ</button>
                <button type="button" class="auction-secondary-btn" id="auction-report" hidden>แจ้งปัญหา</button>
              </div>
              <div class="auction-stat-grid home-auction-stats">
                <div class="auction-stat"><span>จำนวนครั้งที่เสนอราคา</span><strong id="auction-bid-count">0</strong></div>
                <div class="auction-stat"><span>ผู้เข้าร่วม</span><strong id="auction-participant-count">0</strong></div>
                <div class="auction-stat"><span>ราคาเริ่มต้น</span><strong id="auction-starting-price">฿—</strong></div>
                <div class="auction-stat"><span>ต่อเวลาแล้ว</span><strong id="auction-extension-count">0</strong></div>
              </div>
              <div class="auction-payment-box" id="auction-payment-box">
                <strong>คุณชนะการประมูล</strong>
                <p id="auction-payment-copy">ชำระผ่านกระเป๋าเงินภายในเวลาที่กำหนด</p>
                <button type="button" class="auction-primary-btn" id="auction-pay-button">ชำระด้วยกระเป๋าเงิน</button>
              </div>
              <p class="auction-small-note">ไม่มีการกันยอดเงินขณะเสนอราคา ผู้ชนะต้องชำระตามกำหนด</p>
            </section>
            <section class="home-auction-panel auction-terms-panel">
              <h3>เงื่อนไขการประมูล</h3>
              <p id="auction-terms">กำลังโหลด...</p>
            </section>
          </aside>
        </div>
        <div class="auction-error" id="auction-detail-error" role="status" hidden></div>
      </div>
    </section>
  </div>
  <div class="auction-toast" id="auction-toast" role="status" aria-live="polite" hidden></div>

  <footer class="site-footer">
    <div class="container footer-content">
      <a class="brand footer-brand" href="home.php" aria-label="<?= $siteName ?> <?= dkhub_site_text('nav_home') ?>">
        <img src="<?= dkhub_escape($siteLogo) ?>" alt="" class="brand-logo">
        <span class="brand-copy"><strong><?= $siteName ?></strong><small><?= dkhub_site_text('brand_tagline') ?></small></span>
      </a>
      <p><?= dkhub_site_text('footer_tagline') ?></p>
      <span class="footer-copy">© <span id="current-year"><?= date('Y') ?></span> <?= $siteName ?></span>
    </div>
  </footer>
  <?php require __DIR__ . '/_chat_widget.php'; ?>
</body>
</html>

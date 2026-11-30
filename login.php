<?php 
session_start(); 
if (isset($_SESSION["user_id"])) { header("Location: home.php"); exit; }
require_once __DIR__ . '/_settings.php'; 
if (empty($_SESSION['auth_csrf_token']) || !is_string($_SESSION['auth_csrf_token'])) {
    $_SESSION['auth_csrf_token'] = bin2hex(random_bytes(32));
}
?>
<!DOCTYPE html>
<html lang="th">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $siteName ?> - เข้าสู่ระบบ / สมัครสมาชิก</title>
    <link rel="shortcut icon" href="<?= $siteLogo ?>" type="image/png">

    <!-- Core CSS & JS -->
    <link rel="stylesheet" href="services/styles/styles.css">
    <link rel="stylesheet" href="services/styles/theme.css">
    <link rel="stylesheet" href="services/styles/responsive.css">
    <link href="services/vendor/bootstrap-5.1.3/bootstrap.min.css" rel="stylesheet">
    <script src="services/vendor/bootstrap-5.1.3/bootstrap.bundle.min.js"></script>
    <script src="services/vendor/jquery/jquery.min.js"></script>
    <link href="https://kit-pro.fontawesome.com/releases/v7.1.0/css/pro.min.css" rel="stylesheet">
    <script src="services/vendor/sweetalert2/sweetalert2.all.min.js"></script>
    
    <!-- Google Fonts -->
    <link href="services/vendor/fonts.css" rel="stylesheet">

<style>
/* ============================================
   BASE & BACKGROUND
   ============================================ */
:root {
    --auth-primary: #ef233c;
    --auth-hover: #c9182b;
    --auth-bg: rgba(15, 15, 15, 0.97);
    --text-dark: #f4f4f5;
    --text-muted: #a1a1aa;
    --border-color: #303038;
    --input-bg: #17171b;
}

* { box-sizing: border-box; }
body {
    font-family: 'Prompt', 'Kanit', sans-serif;
    margin: 0;
    padding: 100px 24px 32px;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(ellipse at 18% 15%, rgba(239, 35, 60, 0.2), transparent 42%), #090909;
    position: relative;
}

/* พื้นหลังเบลอๆ สีเทาๆ เพื่อให้เห็นการ์ดชัดขึ้น */
body::before {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.12);
    z-index: 1;
}

/* ============================================
   AUTH CARD (กล่องล็อกอิน)
   ============================================ */
.auth-card {
    position: relative;
    z-index: 2;
    width: 100%;
    max-width: 960px;
    display: grid;
    grid-template-columns: 0.9fr 1.1fr;
    background: var(--auth-bg);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 22px;
    padding: 0;
    overflow: hidden;
    box-shadow: 0 25px 70px rgba(0, 0, 0, 0.55);
    animation: slideUp 0.4s ease-out;
}

.auth-topbar {
    position: absolute;
    z-index: 2;
    inset: 0 0 auto;
    height: 74px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 clamp(20px, 5vw, 72px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(9, 9, 9, 0.82);
}
.auth-topbar-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    color: #fff;
    text-decoration: none;
    font-weight: 800;
    letter-spacing: 0.08em;
}
.auth-topbar-brand img { width: 34px; height: 34px; object-fit: cover; border-radius: 8px; }
.auth-topbar-links { display: flex; align-items: center; gap: 24px; }
.auth-topbar-links a { color: #d3d0d1; text-decoration: none; font-size: 0.9rem; }
.auth-topbar-links a:hover { color: #ff5267; }

.auth-visual {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 610px;
    padding: 48px 38px;
    overflow: hidden;
    text-align: center;
    background:
        radial-gradient(circle at 50% 32%, rgba(255, 89, 107, 0.3), transparent 34%),
        linear-gradient(145deg, #ed2039 0%, #a70f24 52%, #38070f 100%);
}
.auth-visual::before,
.auth-visual::after {
    content: "";
    position: absolute;
    width: 270px;
    height: 270px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 50%;
    pointer-events: none;
}
.auth-visual::before { top: -110px; left: -120px; }
.auth-visual::after { right: -165px; bottom: -125px; width: 390px; height: 390px; }
.auth-visual > * { position: relative; z-index: 1; }
.auth-visual-logo {
    width: 94px;
    height: 94px;
    margin-bottom: 26px;
    padding: 8px;
    border: 1px solid rgba(255, 255, 255, 0.35);
    border-radius: 22px;
    background: rgba(10, 10, 10, 0.25);
    object-fit: contain;
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.2);
}
.auth-visual-kicker { color: rgba(255, 255, 255, 0.72); font-size: 0.75rem; letter-spacing: 0.2em; }
.auth-visual h1 { margin: 12px 0; color: #fff; font-size: clamp(1.7rem, 3vw, 2.25rem); font-weight: 800; }
.auth-visual p { max-width: 310px; margin: 0; color: rgba(255, 255, 255, 0.8); line-height: 1.8; }
.auth-visual-action {
    margin-top: 26px;
    padding: 10px 24px;
    border: 1px solid rgba(255, 255, 255, 0.75);
    border-radius: 8px;
    background: transparent;
    color: #fff;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    transition: background 180ms ease, color 180ms ease;
}
.auth-visual-action:hover { background: #fff; color: #a70f24; }
.auth-panel { position: relative; padding: 52px clamp(28px, 5vw, 58px) 42px; align-self: center; }
.auth-panel .btn-close-modal { top: 16px; right: 16px; }

@keyframes slideUp {
    from { opacity: 0; transform: translateY(30px); }
    to { opacity: 1; transform: translateY(0); }
}

/* ปุ่มปิด (X) */
.btn-close-modal {
    position: absolute;
    top: 20px;
    right: 20px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: #202024;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #b4b4bc;
    font-size: 1rem;
    cursor: pointer;
    transition: all 0.2s;
}
.btn-close-modal:hover { background: #303036; color: #fff; }

/* ไอคอนกล่อง 3D ด้านบน */
.auth-icon {
    width: 64px;
    height: 64px;
    background: linear-gradient(135deg, #ff465b, #b80f25);
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 20px;
    box-shadow: 0 10px 20px -5px rgba(239, 35, 60, 0.35);
}
.auth-icon i {
    font-size: 2rem;
    color: #fff;
}

/* หัวข้อ */
.auth-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text-dark);
    text-align: center;
    margin-bottom: 24px;
    font-family: 'Kanit', sans-serif;
}

/* ============================================
   TABS (ปุ่มสลับ เข้าสู่ระบบ / สมัครสมาชิก)
   ============================================ */
.auth-tabs {
    display: flex;
    background: #202024;
    border-radius: 12px;
    padding: 4px;
    margin-bottom: 28px;
}
.auth-tab {
    flex: 1;
    padding: 10px;
    text-align: center;
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--text-muted);
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s ease;
    border: none;
    background: transparent;
}
.auth-tab.active {
    background: #303036;
    color: var(--text-dark);
    box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

/* ============================================
   FORM ELEMENTS
   ============================================ */
.form-group {
    margin-bottom: 20px;
    text-align: left;
}
.form-label {
    display: block;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text-dark);
    margin-bottom: 8px;
}
.input-wrapper {
    position: relative;
}
.input-wrapper i.input-icon {
    position: absolute;
    left: 16px;
    top: 50%;
    transform: translateY(-50%);
    color: #94a3b8;
    font-size: 1rem;
}
.input-wrapper .toggle-password {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
    color: #94a3b8;
    font-size: 1rem;
    cursor: pointer;
    transition: color 0.2s;
}
.input-wrapper .toggle-password:hover { color: var(--auth-primary); }

.form-control {
    width: 100%;
    padding: 14px 16px 14px 44px;
    border: 1.5px solid var(--border-color);
    border-radius: 10px;
    background: var(--input-bg);
    font-family: 'Prompt', sans-serif;
    font-size: 0.95rem;
    color: var(--text-dark);
    transition: all 0.2s ease;
}
.form-control:focus {
    border-color: var(--auth-primary);
    background: #111113;
    box-shadow: 0 0 0 4px rgba(239, 35, 60, 0.14);
    outline: none;
}
.form-control::placeholder {
    color: #a0aec0;
    font-weight: 300;
}

/* ============================================
   BUTTONS & LINKS
   ============================================ */
.btn-auth {
    width: 100%;
    padding: 14px;
    border-radius: 10px;
    background: var(--auth-primary);
    color: #fff;
    font-size: 1rem;
    font-weight: 600;
    border: none;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 10px;
    box-shadow: 0 4px 12px rgba(239, 35, 60, 0.24);
}
.btn-auth:hover {
    background: var(--auth-hover);
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(239, 35, 60, 0.34);
}
.btn-auth:disabled {
    opacity: 0.7;
    cursor: not-allowed;
    transform: none;
}

.auth-links {
    margin-top: 20px;
    text-align: center;
    font-size: 0.85rem;
    color: var(--text-muted);
}
.auth-links a {
    color: var(--auth-primary);
    text-decoration: none;
    font-weight: 600;
    transition: color 0.2s;
}
.auth-links a:hover { color: var(--auth-hover); text-decoration: underline; }

/* Honeypot */
.hp { position: absolute; left: -9999px; top: -9999px; width:1px; height:1px; overflow:hidden; }

/* Responsive */
@media (max-width: 700px) {
    body { padding: 92px 16px 24px; align-items: flex-start; }
    .auth-topbar { height: 66px; padding: 0 18px; }
    .auth-topbar-links { gap: 14px; }
    .auth-topbar-links a { font-size: 0.8rem; }
    .auth-card { max-width: 520px; grid-template-columns: 1fr; margin: 0 auto; border-radius: 18px; }
    .auth-visual { min-height: 250px; padding: 28px 24px; }
    .auth-visual-logo { width: 64px; height: 64px; margin-bottom: 14px; border-radius: 16px; }
    .auth-visual h1 { margin: 8px 0; font-size: 1.55rem; }
    .auth-visual p { font-size: 0.9rem; }
    .auth-visual-action { margin-top: 14px; padding: 8px 18px; }
    .auth-panel { padding: 38px 24px 28px; }
    .auth-panel .btn-close-modal { top: 10px; right: 10px; }
    .auth-title { font-size: 1.3rem; }
}
@media (max-width: 380px) {
    .auth-topbar-links { gap: 9px; }
    .auth-topbar-links a { font-size: 0.74rem; }
    .auth-panel { padding-right: 18px; padding-left: 18px; }
}
</style>
    <link rel="stylesheet" href="services/styles/premium.css">
</head>
<body>

<header class="auth-topbar">
    <a class="auth-topbar-brand" href="home.php">
        <img src="<?= $siteLogo ?>" alt="">
        <span><?= $siteName ?></span>
    </a>
    <nav class="auth-topbar-links" aria-label="เมนูหลัก">
        <a href="home.php"><?= dkhub_site_text('nav_home') ?></a>
        <a href="shop.php"><?= dkhub_site_text('nav_shop') ?></a>
        <a href="auctions.php"><?= dkhub_site_text('nav_auction') ?></a>
    </nav>
</header>

<!-- ====== AUTH CARD ====== -->
<div class="auth-card">
    <aside class="auth-visual">
        <img class="auth-visual-logo" src="<?= $siteLogo ?>" alt="โลโก้ DKHUB Studio">
        <span class="auth-visual-kicker"><?= dkhub_site_text('home_about_title_first') ?> <?= dkhub_site_text('home_about_title_second') ?></span>
        <h1>ยินดีต้อนรับสู่ <?= $siteName ?></h1>
        <p id="authVisualCopy">ยังไม่มีบัญชีใช่ไหม? สมัครสมาชิกเพื่อเริ่มใช้งานร้านค้าและติดตามคำสั่งซื้อของคุณ</p>
        <button type="button" class="auth-visual-action" id="authVisualAction" onclick="switchTab('register')">สร้างบัญชี</button>
    </aside>

    <section class="auth-panel" aria-label="บัญชีสมาชิก">
        <a href="home.php" class="btn-close-modal" aria-label="กลับหน้าหลัก"><i class="fa-solid fa-xmark"></i></a>

        <div class="auth-icon">
            <i class="fa-solid fa-cube"></i>
        </div>
        <h2 class="auth-title" id="authTitle">เข้าสู่ระบบบัญชีร้าน</h2>

        <div class="auth-tabs" role="tablist" aria-label="เลือกการดำเนินการ">
            <button type="button" class="auth-tab active" id="tab-login" role="tab" aria-selected="true" onclick="switchTab('login')">เข้าสู่ระบบ</button>
            <button type="button" class="auth-tab" id="tab-register" role="tab" aria-selected="false" onclick="switchTab('register')">สมัครสมาชิก</button>
        </div>

    <!-- Honeypot (ซ่อนไว้กันบอท) -->
    <div class="hp" aria-hidden="true">
        <input type="text" id="middle_name" name="middle_name" autocomplete="off" tabindex="-1" />
    </div>

    <!-- ================= FORM: LOGIN ================= -->
    <form id="form-login">
        <div class="form-group">
            <label class="form-label" for="login_user">ชื่อผู้ใช้ / อีเมล</label>
            <div class="input-wrapper">
                <i class="fa-duotone fa-user input-icon"></i>
                <input type="text" id="login_user" class="form-control" placeholder="กรอกชื่อผู้ใช้หรืออีเมล" autocomplete="username" maxlength="254" required>
            </div>
        </div>

        <div class="form-group">
            <label class="form-label" for="login_pass">รหัสผ่าน</label>
            <div class="input-wrapper">
                <i class="fa-duotone fa-lock input-icon"></i>
                <input type="password" id="login_pass" class="form-control" placeholder="กรอกรหัสผ่าน" autocomplete="current-password" maxlength="72" required>
                <i class="fa-duotone fa-eye-slash toggle-password" onclick="togglePassword('login_pass', this)"></i>
            </div>
        </div>

        <div style="text-align: right; margin-bottom: 12px;">
            <a href="forgot_password.php" style="font-size: 0.8rem; color: var(--auth-primary); text-decoration: none;">ลืมรหัสผ่าน?</a>
        </div>

        <button type="submit" class="btn-auth" id="btn-login-submit">
            <i class="fa-duotone fa-arrow-right-to-bracket"></i> เข้าสู่ระบบ
        </button>
    </form>

    <!-- ================= FORM: REGISTER ================= -->
    <form id="form-register" style="display: none;">
        <div class="form-group">
            <label class="form-label" for="reg_user">ชื่อผู้ใช้</label>
            <div class="input-wrapper">
                <i class="fa-duotone fa-user input-icon"></i>
                <input type="text" id="reg_user" class="form-control" placeholder="ตัวอักษรอังกฤษ ตัวเลข . _ - (3-32 ตัว)" pattern="[A-Za-z0-9._-]{3,32}" minlength="3" maxlength="32" autocomplete="username" required>
            </div>
        </div>

        <div class="form-group">
            <label class="form-label" for="reg_email">อีเมล (ไม่บังคับ หากไม่กรอกจะกู้บัญชีทางอีเมลไม่ได้)</label>
            <div class="input-wrapper">
                <i class="fa-duotone fa-envelope input-icon"></i>
                <input type="email" id="reg_email" class="form-control" placeholder="example@email.com (ถ้ามี)" maxlength="254" autocomplete="email">
            </div>
        </div>

        <div class="form-group">
            <label class="form-label" for="reg_pass">รหัสผ่าน</label>
            <div class="input-wrapper">
                <i class="fa-duotone fa-lock input-icon"></i>
                <input type="password" id="reg_pass" class="form-control" placeholder="อย่างน้อย 6 ตัวอักษร" minlength="6" maxlength="72" autocomplete="new-password" required>
                <i class="fa-duotone fa-eye-slash toggle-password" onclick="togglePassword('reg_pass', this)"></i>
            </div>
        </div>

        <div class="form-group">
            <label class="form-label" for="reg_confirm_pass">ยืนยันรหัสผ่าน</label>
            <div class="input-wrapper">
                <i class="fa-duotone fa-shield-check input-icon"></i>
                <input type="password" id="reg_confirm_pass" class="form-control" placeholder="ยืนยันรหัสผ่านอีกครั้ง" minlength="6" maxlength="72" autocomplete="new-password" required>
            </div>
        </div>

        <button type="submit" class="btn-auth" id="btn-register-submit">
            <i class="fa-duotone fa-user-plus"></i> สมัครสมาชิก
        </button>
    </form>

    </section>
</div>

<!-- ====== JAVASCRIPT LOGIC ====== -->
<script>
    const authCsrfToken = <?= json_encode($_SESSION['auth_csrf_token']) ?>;

    // ฟังก์ชันสลับ Tab
    function switchTab(tab) {
        const registering = tab === 'register';
        if (tab === 'login') {
            document.getElementById('tab-login').classList.add('active');
            document.getElementById('tab-register').classList.remove('active');
            document.getElementById('tab-login').setAttribute('aria-selected', 'true');
            document.getElementById('tab-register').setAttribute('aria-selected', 'false');
            document.getElementById('form-login').style.display = 'block';
            document.getElementById('form-register').style.display = 'none';
            document.getElementById('authTitle').innerText = 'เข้าสู่ระบบบัญชีร้าน';
        } else {
            document.getElementById('tab-register').classList.add('active');
            document.getElementById('tab-login').classList.remove('active');
            document.getElementById('tab-login').setAttribute('aria-selected', 'false');
            document.getElementById('tab-register').setAttribute('aria-selected', 'true');
            document.getElementById('form-login').style.display = 'none';
            document.getElementById('form-register').style.display = 'block';
            document.getElementById('authTitle').innerText = 'สร้างบัญชีร้านของคุณ';
        }
        document.getElementById('authVisualCopy').innerText = registering
            ? 'มีบัญชี DKHUB อยู่แล้ว? เข้าสู่ระบบเพื่อไปต่อได้เลย'
            : 'ยังไม่มีบัญชีใช่ไหม? สมัครสมาชิกเพื่อเริ่มใช้งานร้านค้าและติดตามคำสั่งซื้อของคุณ';
        const visualAction = document.getElementById('authVisualAction');
        visualAction.innerText = registering ? 'เข้าสู่ระบบ' : 'สร้างบัญชี';
        visualAction.onclick = () => switchTab(registering ? 'login' : 'register');
    }

    // ตรวจสอบ URL parameter (ถ้าเข้าจากปุ่ม "สมัครสมาชิก" ให้เปิดแท็บสมัครเลย)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('tab') === 'register') {
        switchTab('register');
    }

    function authRequestError(xhr) {
        return xhr.responseJSON && xhr.responseJSON.message
            ? xhr.responseJSON.message
            : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้';
    }

    // ฟังก์ชันซ่อน/แสดงรหัสผ่าน
    function togglePassword(inputId, icon) {
        const input = document.getElementById(inputId);
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        } else {
            input.type = 'password';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        }
    }

    // ================= LOGIN AJAX =================
    $('#form-login').on('submit', function(e) {
        e.preventDefault();
        var u = $('#login_user').val().trim();
        var p = $('#login_pass').val();
        var hp = $('#middle_name').val(); // Honeypot

        if (!u || !p) {
            Swal.fire({ toast: true, position: 'top-end', icon: 'warning', title: 'กรุณากรอกข้อมูลให้ครบ', showConfirmButton: false, timer: 3000 });
            return;
        }
        if (hp) return; // ถ้าเป็นบอทให้หยุด

        var btn = $('#btn-login-submit');
        btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>กำลังเข้าสู่ระบบ...');

        var formData = new FormData();
        formData.append('user', u);
        formData.append('pass', p);
        formData.append('csrf_token', authCsrfToken);

        $.ajax({
            type: 'POST',
            url: 'services/login.php',
            data: formData,
            contentType: false,
            processData: false,
            dataType: 'json',
        }).done(function(res) {
            if (res.status == "success") {
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'เข้าสู่ระบบสำเร็จ!', showConfirmButton: false, timer: 1500 });
                setTimeout(() => { window.location.href = 'home.php'; }, 1500);
            } else {
                Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: res.message, showConfirmButton: false, timer: 3000 });
                btn.prop('disabled', false).html('<i class="fa-duotone fa-arrow-right-to-bracket"></i> เข้าสู่ระบบ');
            }
        }).fail((xhr) => {
            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: authRequestError(xhr), showConfirmButton: false, timer: 3000 });
            btn.prop('disabled', false).html('<i class="fa-duotone fa-arrow-right-to-bracket"></i> เข้าสู่ระบบ');
        });
    });

    // ================= REGISTER AJAX =================
    $('#form-register').on('submit', function(e) {
        e.preventDefault();
        var u = $('#reg_user').val().trim();
        var email = $('#reg_email').val().trim();
        var p = $('#reg_pass').val();
        var cp = $('#reg_confirm_pass').val();

        if (!u || !p || !cp) {
            Swal.fire({ toast: true, position: 'top-end', icon: 'warning', title: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบ', showConfirmButton: false, timer: 3000 });
            return;
        }
        if (p !== cp) {
            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'รหัสผ่านไม่ตรงกัน', showConfirmButton: false, timer: 3000 });
            return;
        }

        var btn = $('#btn-register-submit');
        btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>กำลังสมัครสมาชิก...');

        var formData = new FormData();
        formData.append('user', u);
        formData.append('email', email);
        formData.append('pass', p);
        formData.append('pass2', cp);
        formData.append('csrf_token', authCsrfToken);

        $.ajax({
            type: 'POST',
            url: 'services/register.php',
            data: formData,
            contentType: false,
            processData: false,
            dataType: 'json',
        }).done(function(res) {
            if (res.status == "success") {
                Swal.fire({ icon: 'success', title: 'สมัครสมาชิกสำเร็จ!', text: 'กรุณาเข้าสู่ระบบ', confirmButtonText: 'ตกลง' }).then(() => {
                    switchTab('login'); // สลับไปหน้า Login อัตโนมัติ
                    $('#reg_user, #reg_email, #reg_pass, #reg_confirm_pass').val(''); // ล้างค่า
                });
            } else {
                Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: res.message });
            }
        }).fail((xhr) => {
            Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: authRequestError(xhr) });
        }).always(() => {
            btn.prop('disabled', false).html('<i class="fa-duotone fa-user-plus"></i> สมัครสมาชิก');
        });
    });
</script>

<script src="services/js/bgm.js"></script>
<script src="services/js/premium.js" defer></script>
</body>
</html>

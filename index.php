<?php
$allowedPages = [
    'home',
    'shop',
    'category',
    'product',
    'angpao',
    'contact',
    'login',
    'register',
    'profile',
    'history',
    'admin',
    'service',
    'redeem',
    'wishlist',
];

if (isset($_GET['pages']) && is_string($_GET['pages']) && $_GET['pages'] !== '') {
    $page = basename((string)$_GET['pages']);
    if (!in_array($page, $allowedPages, true)) {
        http_response_code(404);
        exit('ไม่พบหน้าที่ต้องการ');
    }

    require __DIR__ . '/' . $page . '.php';
    exit;
}

header('Location: home.php');
exit;

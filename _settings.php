<?php
if (!defined('DATA_DIR')) require_once __DIR__ . '/db.php';
require_once __DIR__ . '/lib/site_copy.php';
$_st = json_read('settings.json');
$siteNameValue = trim((string)($_st['site_name'] ?? ''));
$siteName     = htmlspecialchars($siteNameValue !== '' ? $siteNameValue : 'DKHUB Studio', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$siteLogoValue = trim((string)($_st['logo'] ?? ''));
$siteLogo     = htmlspecialchars($siteLogoValue !== '' ? $siteLogoValue : 'assets/dkhub-studio-logo.png', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$siteCopyDefaults = dkhub_site_copy_defaults();
$siteCopyStored = is_array($_st['site_copy'] ?? null) ? $_st['site_copy'] : [];
$siteCopy = array_merge($siteCopyDefaults, $siteCopyStored);
function dkhub_site_text(string $key): string
{
    global $siteCopy, $siteCopyDefaults;
    $value = trim((string)($siteCopy[$key] ?? ''));
    if ($value === '') $value = (string)($siteCopyDefaults[$key] ?? '');
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
$colorPrimary = htmlspecialchars($_st['color_primary'] ?? '#ef233c');
$colorSec     = htmlspecialchars($_st['color_secondary'] ?? '#090909');
$shopInfo     = htmlspecialchars($_st['shop_info'] ?? 'ศูนย์รวมสินค้าและบริการดิจิทัล');
$announcement = htmlspecialchars($_st['announcement'] ?? '');
$facebookUrl  = htmlspecialchars($_st['facebook'] ?? '');
$walletNumber = htmlspecialchars($_st['wallet'] ?? '');
$bankName     = htmlspecialchars($_st['bank_name'] ?? 'ไม่ได้ตั้งค่า');
$bankType     = htmlspecialchars($_st['bank_type'] ?? 'ไม่ได้ตั้งค่า');
$bankAccount  = htmlspecialchars($_st['bank_account'] ?? '-');
unset($_st);

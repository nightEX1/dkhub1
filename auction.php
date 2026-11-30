<?php
$auctionId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
$destination = 'home.php';
if ($auctionId && $auctionId > 0) {
    $destination .= '?auction=' . (int)$auctionId;
}
header('Location: ' . $destination . '#auctions', true, 302);
exit;

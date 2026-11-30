document.addEventListener('click', async event => {
  const button = event.target.closest('[data-auction-payment]');
  if (!button || button.disabled) return;

  button.disabled = true;
  try {
    const body = new URLSearchParams({
      auction_id: button.dataset.auctionId,
      csrf_token: button.dataset.csrfToken
    });
    const response = await fetch('services/auctions/pay.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body
    });
    const result = await response.json();
    if (!response.ok || result.status !== 'success') {
      throw new Error(result.message || 'ไม่สามารถชำระเงินได้ กรุณาลองใหม่');
    }

    await Swal.fire({
      icon: 'success',
      title: 'ชำระเงินสำเร็จ',
      text: result.message
    });
    window.location.reload();
  } catch (error) {
    await Swal.fire({
      icon: 'error',
      title: 'ชำระเงินไม่สำเร็จ',
      text: error instanceof Error ? error.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่'
    });
  } finally {
    button.disabled = false;
  }
});

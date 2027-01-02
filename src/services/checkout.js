const serviceFee = 1000

export function hitungCheckout(product, quantity, promoCode) {
  const harga = Number(product.harga)
  const subtotal = harga * quantity
  const promoValid = promoCode.trim().toUpperCase() === 'HEMAT10'
  const discount = promoValid ? Math.round(subtotal * 0.1) : 0
  const total = subtotal + serviceFee - discount
  return { harga, serviceFee, subtotal, promoValid, discount, total }
}

// Pesanan lama hanya menyimpan subtotal item dan total akhir.
// Tampilkan rincian tarif sekarang hanya bila perhitungannya cocok.
export function rincianPesanan(order) {
  const subtotal = order.items.reduce((sum, item) => sum + item.subtotal, 0)
  const selisih = order.totalHarga - subtotal
  const diskon = Math.round(subtotal * 0.1)
  if (selisih === serviceFee) return { serviceFee, discount: 0 }
  if (selisih === serviceFee - diskon && selisih !== 0) {
    return { serviceFee, discount: diskon }
  }
  return { adjustment: selisih }
}

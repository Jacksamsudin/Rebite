import test from 'node:test'
import assert from 'node:assert/strict'
import { hitungCheckout, rincianPesanan } from './checkout.js'

test('memakai harga transaksi dari katalog', () => {
  const result = hitungCheckout({ harga: 10000, hargaNormal: 20000 }, 2, '')
  assert.equal(result.total, 21000)
  assert.equal(result.discount, 0)
})

test('promo hanya berlaku pada subtotal dan dibulatkan', () => {
  const result = hitungCheckout({ harga: 10005 }, 1, ' hemat10 ')
  assert.equal(result.discount, 1001)
  assert.equal(result.total, 10004)
})

test('rincian riwayat cocok dengan promo dan biaya checkout', () => {
  const items = [{ subtotal: 40000 }]
  assert.deepEqual(rincianPesanan({ items, totalHarga: 37000 }), { serviceFee: 1000, discount: 4000 })
  assert.deepEqual(rincianPesanan({ items, totalHarga: 41000 }), { serviceFee: 1000, discount: 0 })
  assert.deepEqual(rincianPesanan({ items, totalHarga: 39000 }), { adjustment: -1000 })
})

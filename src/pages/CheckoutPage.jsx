import { hitungCheckout } from '../services/checkout'
import { requestApi } from '../services/api'
import { getMakananById } from '../services/makananService'
import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import '../styles/CheckoutPage.css'

function formatRupiah(harga) {
  return Number(harga || 0).toLocaleString('id-ID')
}

function CheckoutPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [makanan, setMakanan] = useState(location.state?.makanan)

  const [quantity, setQuantity] = useState(1)
  const [promoCode, setPromoCode] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('ewallet')
  const [message, setMessage] = useState('')
  const [budget, setBudget] = useState('')
  const [budgetRecommendations, setBudgetRecommendations] = useState([])
  const [budgetMessage, setBudgetMessage] = useState('')
  const [isRecommending, setIsRecommending] = useState(false)

  const paying = useRef(false)
  const [isPaying, setIsPaying] = useState(false)
  const [loading, setLoading] = useState(Boolean(location.state?.makanan?.id))

  useEffect(() => {
    const item = location.state?.makanan
    if (!item?.id) return
    let active = true
    getMakananById(item.id)
      .then(product => {
        if (active) setMakanan({ ...product, foto: product.gambar || item.foto })
      })
      .catch(error => {
        if (active) {
          setMakanan(null)
          setMessage(error.message)
        }
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [location.state])

  if (loading) return <p>Memeriksa harga dan stok...</p>
  if (!makanan) {
    return (
      <main className="checkout-page">
        <header className="checkout-heading">
          <p className="checkout-eyebrow">REBITE FOOD RESCUE</p>
          <h1>Checkout</h1>
          <p>{message || 'Data makanan tidak ditemukan.'}</p>
        </header>

        <button
          type="button"
          className="button-primary"
          onClick={() => navigate('/beranda')}
        >
          Kembali ke Beranda
        </button>
      </main>
    )
  }

  const stok = Math.max(0, Math.floor(Number(makanan.stok) || 0))
  const hargaNormal = Number(makanan.hargaNormal) || 0
  const { harga, serviceFee, subtotal, promoValid, discount, total } =
    hitungCheckout(makanan, quantity, promoCode)

  function handlePromo() {
    if (promoValid) {
      setMessage('Kode promo berhasil digunakan!')
    } else {
      setMessage('Kode promo tidak valid.')
    }
  }

  async function handleBudgetRecommendation(event) {
    event.preventDefault()
    const amount = Number(budget)
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setBudgetMessage('Masukkan budget dalam angka yang valid.')
      return
    }

    setIsRecommending(true)
    setBudgetMessage('Meminta rekomendasi AI...')
    try {
      const result = await requestApi('/orders/budget-recommendation', 'POST', { budget: amount })
      setBudgetRecommendations(result.recommendations || [])
      setBudgetMessage(result.message || '')
    } catch (error) {
      setBudgetRecommendations([])
      setBudgetMessage(error.message || 'Rekomendasi AI sedang tidak tersedia.')
    } finally {
      setIsRecommending(false)
    }
  }

  function chooseRecommendation(recommendation) {
    setMakanan({
      ...recommendation,
      foto: recommendation.gambar,
      penjual: recommendation.namaToko,
    })
    setQuantity(recommendation.quantity)
    setMessage('Paket rekomendasi dipilih. Rincian checkout sudah diperbarui.')
  }

  async function handlePayment(event) {
    event.preventDefault()
    if (paying.current) return

    if (stok < 1) {
      setMessage('Maaf, stok makanan sudah habis.')
      return
    }

    if (quantity < 1 || quantity > stok) {
      setMessage(`Jumlah pesanan maksimal ${stok} paket.`)
      return
    }

    const token = sessionStorage.getItem('rebite_token')
    const productId = Number(makanan.id)
    if (!token) {
      setMessage('Sesi login tidak ditemukan. Silakan masuk kembali.')
      return
    }
    if (!Number.isInteger(productId) || productId < 1) {
      setMessage('Produk ini belum terhubung ke katalog backend.')
      return
    }

    paying.current = true
    setIsPaying(true)
    try {
      const result = await requestApi('/orders/checkout', 'POST', {
        productId, quantity, paymentMethod, promoCode, expectedPrice: harga,
      })
      navigate(`/order-ticket?orderId=${result.id}`, { replace: true })
    } catch (error) {
      paying.current = false
      setIsPaying(false)
      setMessage(error.message || 'Tidak dapat terhubung ke backend.')
    }
  }

  return (
    <main className="checkout-page">
      <header className="checkout-heading">
        <p className="checkout-eyebrow">REBITE FOOD RESCUE</p>
        <h1>Checkout</h1>
        <p>Selangkah lagi menuju makanan favoritmu.</p>
      </header>

      <section className="checkout-card checkout-budget-card" aria-labelledby="budget-recommendation-title">
        <h2 id="budget-recommendation-title">Pilih paket sesuai budget</h2>
        <p className="checkout-budget-description">
          AI akan memilih paket dari katalog yang sesuai dengan budget dan stok.
        </p>
        <form className="checkout-budget-form" onSubmit={handleBudgetRecommendation}>
          <label htmlFor="budget-amount">Budget kamu</label>
          <div className="checkout-budget-controls">
            <input
              id="budget-amount"
              type="number"
              min="1"
              step="1"
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              placeholder="Contoh: 30000"
              required
            />
            <button className="button-secondary" type="submit" disabled={isRecommending}>
              {isRecommending ? 'Mencari...' : 'Cari rekomendasi'}
            </button>
          </div>
        </form>
        {budgetMessage && <p className="checkout-budget-message" role="status">{budgetMessage}</p>}
        {budgetRecommendations.length > 0 && (
          <div className="checkout-budget-results">
            {budgetRecommendations.map((recommendation) => (
              <article className="checkout-budget-result" key={recommendation.id}>
                <div>
                  <h3>{recommendation.nama}</h3>
                  <p>{recommendation.quantity} paket · {recommendation.kategori} · Rp{formatRupiah(recommendation.estimatedTotal)}</p>
                  <p>{recommendation.reason}</p>
                </div>
                <button type="button" className="button-secondary" onClick={() => chooseRecommendation(recommendation)}>
                  Pilih
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <form className="checkout-layout" onSubmit={handlePayment}>
        <section className="checkout-card">
          <h2>Ringkasan Pesanan</h2>

          <article className="checkout-product">
            <div className="checkout-product-image">
              {makanan.foto ? (
                <img
                  src={makanan.foto}
                  alt={makanan.nama || 'Foto makanan'}
                />
              ) : (
                '🥐'
              )}
            </div>

            <div className="checkout-product-info">
              <h3>{makanan.nama || 'Nama makanan'}</h3>
              <p>{makanan.namaToko || 'Penjual ReBite'}</p>

              {hargaNormal > harga && (
                <del>Rp{formatRupiah(hargaNormal)}</del>
              )}

              <strong>Rp{formatRupiah(harga)}</strong>
            </div>
          </article>

          <p className="checkout-stock">
            Stok tersedia: <strong>{stok}</strong>
          </p>

          <div className="checkout-quantity">
            <label htmlFor="quantity">Jumlah paket</label>

            <div className="quantity-controls">
              <button
                type="button"
                onClick={() => {
                  setQuantity((current) => Math.max(1, current - 1))
                  setMessage('')
                }}
                disabled={quantity <= 1}
                aria-label="Kurangi jumlah"
              >
                −
              </button>

              <span>{quantity}</span>

              <button
                type="button"
                onClick={() => {
                  setQuantity((current) => Math.min(stok, current + 1))
                  setMessage('')
                }}
                disabled={quantity >= stok || stok < 1}
                aria-label="Tambah jumlah"
              >
                +
              </button>
            </div>
          </div>

          <div className="checkout-promo">
            <label htmlFor="promo">Kode promo</label>

            <div className="promo-controls">
              <input
                id="promo"
                type="text"
                placeholder="Contoh: HEMAT10"
                value={promoCode}
                onChange={(event) => {
                  setPromoCode(event.target.value)
                  setMessage('')
                }}
              />

              <button
                type="button"
                className="button-secondary"
                onClick={handlePromo}
              >
                Gunakan
              </button>
            </div>
          </div>

          <div className="checkout-payment">
            <h2>Metode Pembayaran</h2>

            <label className="payment-option">
              <input
                type="radio"
                name="payment"
                value="ewallet"
                checked={paymentMethod === 'ewallet'}
                onChange={(event) => setPaymentMethod(event.target.value)}
              />
              <span>👛</span>
              <span>E-Wallet</span>
            </label>

            <label className="payment-option">
              <input
                type="radio"
                name="payment"
                value="card"
                checked={paymentMethod === 'card'}
                onChange={(event) => setPaymentMethod(event.target.value)}
              />
              <span>💳</span>
              <span>Kartu Debit/Kredit</span>
            </label>
          </div>
        </section>

        <aside className="checkout-card checkout-summary">
          <h2>Rincian Pembayaran</h2>

          <div className="summary-row">
            <span>Subtotal</span>
            <span>Rp{formatRupiah(subtotal)}</span>
          </div>

          <div className="summary-row">
            <span>Biaya layanan</span>
            <span>Rp{formatRupiah(serviceFee)}</span>
          </div>

          {discount > 0 && (
            <div className="summary-row discount-row">
              <span>Diskon promo</span>
              <span>-Rp{formatRupiah(discount)}</span>
            </div>
          )}

          <div className="summary-total">
            <span>Total pembayaran</span>
            <strong>Rp{formatRupiah(total)}</strong>
          </div>

          <button
            type="submit"
            className="button-primary"
            disabled={isPaying || stok < 1}
          >
            {isPaying ? 'Memproses...' : 'Bayar Sekarang'}
          </button>
          {message && <p className="checkout-message" role="alert">{message}</p>}
        </aside>
      </form>
    </main>
  )
}

export default CheckoutPage

import heroImage from '../assets/hero.png';

import { useEffect, useState } from 'react';
import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import { getMakananById } from '../services/makananService.js';
import { tanyaAI } from '../services/aiService.js';

import Navbar from '../components/navbar';
import '../styles/DetailMakanan.css';

import nasiAyam from '../assets/nasi-ayam.jpeg';
import paketBento from '../assets/Paket bento.jpeg';
import rotiPastri from '../assets/Roti dan pastri.jpeg';
import saladBuah from '../assets/Salad Buah.jpeg';

const gambarMakanan = {
  'Nasi Ayam': nasiAyam,
  'Roti dan Pastry': rotiPastri,
  'Salad Buah': saladBuah,
  'Paket Bento': paketBento,
};

function formatRupiah(harga) {
  const nilai = Number(harga);

  if (!Number.isFinite(nilai)) {
    return 'Harga belum tersedia';
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai);
}

function DetailMakanan() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const idMakanan = searchParams.get('id');

  const [makanan, setMakanan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pertanyaan, setPertanyaan] = useState('');
  const [jawabanAI, setJawabanAI] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [errorAI, setErrorAI] = useState('');

  useEffect(() => {
    let aktif = true;

    async function ambilDetailMakanan() {
      try {
        setLoading(true);
        setError('');

        if (!idMakanan) {
          throw new Error('ID makanan tidak ditemukan.');
        }

        const data = await getMakananById(idMakanan);

        if (aktif) {
          setMakanan(data);
        }
      } catch (err) {
        if (aktif) {
          setError(
            err.message || 'Gagal mengambil detail makanan.'
          );
          setMakanan(null);
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    }

    ambilDetailMakanan();

    return () => {
      aktif = false;
    };
  }, [idMakanan]);

  const onKembali = () => navigate('/beranda');

  const onPesan = (item) => {
    navigate('/checkout', {
      state: { makanan: { ...item, foto: item.gambar || gambarMakanan[item.nama] } },
    });
  };

  async function handleTanyaAI(event) {
    event.preventDefault();

    try {
      setLoadingAI(true);
      setErrorAI('');
      setJawabanAI('');

      const result = await tanyaAI(
        idMakanan,
        pertanyaan
      );

      setJawabanAI(result);
    } catch (err) {
      setErrorAI(
        err.message || 'Gagal mendapatkan jawaban AI.'
      );
    } finally {
      setLoadingAI(false);
    }
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="detail-makanan">
          <p role="status">Memuat detail makanan...</p>
        </main>
      </>
    );
  }

  if (error || !makanan) {
    return (
      <>
        <Navbar />
        <main className="detail-makanan">
          <p role="alert">
            {error || 'Data makanan tidak ditemukan.'}
          </p>

          <button type="button" onClick={onKembali}>
            Kembali
          </button>
        </main>
      </>
    );
  }

  const harga = Number(makanan.harga);
  const hargaNormal = Number(makanan.hargaNormal);
  const stok = Number(makanan.stok);

  const memilikiDiskon =
    Number.isFinite(harga) &&
    Number.isFinite(hargaNormal) &&
    hargaNormal > harga &&
    harga >= 0;

  const persentaseDiskon = memilikiDiskon
    ? Math.round(((hargaNormal - harga) / hargaNormal) * 100)
    : 0;

  const stokTersedia =
    makanan.isAvailable &&
    Number.isFinite(stok) &&
    stok > 0;

  const gambar =
    makanan.gambar ||
    gambarMakanan[makanan.nama] ||
    heroImage;

  return (
    <>
      <Navbar />

      <main className="detail-makanan">
        <button
          type="button"
          className="detail-back-button"
          onClick={onKembali}
        >
          &larr; Kembali
        </button>

        <section className="detail-card">
          <div className="detail-image">
            <img
              src={gambar}
              alt={makanan.nama}
              className="detail-food-image"
              onError={(event) => {
                event.currentTarget.src = heroImage;
              }}
            />

            {memilikiDiskon && (
              <span className="detail-discount">
                Hemat {persentaseDiskon}%
              </span>
            )}

            {!stokTersedia && (
              <span className="detail-stock-badge">
                Stok Habis
              </span>
            )}
          </div>

          <div className="detail-content">
            <p className="detail-category">
              {makanan.kategori || 'Kategori belum tersedia'}
            </p>

            <h1>
              {makanan.nama || 'Nama makanan belum tersedia'}
            </h1>

            <p className="detail-description">
              {makanan.deskripsi ||
                'Deskripsi belum tersedia.'}
            </p>

            <div className="detail-prices">
              {memilikiDiskon && (
                <span className="detail-original-price">
                  {formatRupiah(hargaNormal)}
                </span>
              )}

              <strong>{formatRupiah(harga)}</strong>

              {memilikiDiskon && (
                <span className="detail-saving">
                  Hemat {formatRupiah(hargaNormal - harga)}
                </span>
              )}
            </div>

            <p className="detail-stock">
              Stok tersedia:{' '}
              <strong>{stokTersedia ? stok : 0}</strong>
            </p>

            <div className="detail-seller">
              <div className="detail-seller-avatar">
                {makanan.namaToko?.charAt(0)?.toUpperCase() || '?'}
              </div>

              <div>
                <p className="detail-seller-label">
                  Dijual oleh
                </p>

                <strong>
                  {makanan.namaToko ||
                    'Informasi penjual belum tersedia'}
                </strong>

                <p className="detail-seller-label">
                  {makanan.alamatToko || ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="detail-order-button"
              disabled={!stokTersedia}
              onClick={() => onPesan(makanan)}
            >
              {stokTersedia
                ? 'Pesan Sekarang'
                : 'Stok Habis'}
            </button>
          </div>
        </section>

        {/* AI FOOD INFORMATION */}
        <section className="detail-ai">
          <div className="detail-ai-heading">
            <span className="detail-ai-icon">✦</span>

            <div>
              <h2>AI Food Information</h2>
              <p>
                Punya pertanyaan tentang makanan ini?
                Tanya AI Rebite!
              </p>
            </div>
          </div>

          <form onSubmit={handleTanyaAI}>
            <textarea
              value={pertanyaan}
              onChange={(event) => {
                setPertanyaan(event.target.value);
              }}
              placeholder="Contoh: Apa keunggulan makanan ini?"
              maxLength={1000}
              rows={3}
              required
            />

            <div className="detail-ai-footer">
              <small>
                {pertanyaan.length}/1000 karakter
              </small>

              <button
                type="submit"
                disabled={
                  loadingAI || !pertanyaan.trim()
                }
              >
                {loadingAI
                  ? 'Memproses...'
                  : 'Tanyakan kepada AI'}
              </button>
            </div>
          </form>

          {errorAI && (
            <div className="detail-ai-error" role="alert">
              {errorAI}
            </div>
          )}

          {jawabanAI && (
            <div className="detail-ai-answer" aria-live="polite">
              <h3>{jawabanAI.source === 'ai' ? 'Jawaban AI Rebite' : 'Deskripsi katalog (tanpa AI)'}</h3>
              <p>{jawabanAI.answer}</p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

export default DetailMakanan;

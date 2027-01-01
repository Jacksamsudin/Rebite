
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/navbar';
import { getDaftarMakanan } from '../services/makananService.js';
import { getRekomendasiAI } from '../services/aiService.js';
import '../styles/HomePage.css';

import paketBento from '../assets/Paket bento.jpeg';
import rotiPastri from '../assets/Roti dan pastri.jpeg';
import saladBuah from '../assets/Salad Buah.jpeg';
import nasiAyam from '../assets/nasi-ayam.jpeg';

const gambarMakanan = {
    'Paket Bento': paketBento,
    'Roti dan Pastry': rotiPastri,
    'Salad Buah': saladBuah,
    'Nasi Ayam': nasiAyam,
};

const formatRupiah = (harga) => {
    const nilai = Number(harga);

    if (!Number.isFinite(nilai)) return 'Harga belum tersedia';

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(nilai);
};

function HomePage() {
    const [kataKunci, setKataKunci] = useState('');
    const [kategoriAktif, setKategoriAktif] = useState('Semua');

    const [daftarMakanan, setDaftarMakanan] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [rekomendasiAI, setRekomendasiAI] = useState([]);
    const [loadingAI, setLoadingAI] = useState(true);
    const [errorAI, setErrorAI] = useState('');

    useEffect(() => {
        async function ambilMakanan() {
            try {
                setLoading(true);
                setError('');

                const data = await getDaftarMakanan();
                setDaftarMakanan(data);
            } catch (err) {
                setError(err.message || 'Gagal mengambil data makanan.');
            } finally {
                setLoading(false);
            }
        }

        ambilMakanan();
    }, []);

    useEffect(() => {
        async function ambilRekomendasiAI() {
            try {
                setLoadingAI(true);
                setErrorAI('');

                const data = await getRekomendasiAI();
                setRekomendasiAI(data);
            } catch (err) {
                setErrorAI(
                    err.message || 'Gagal mengambil rekomendasi AI.'
                );
            } finally {
                setLoadingAI(false);
            }
        }

        ambilRekomendasiAI();
    }, []);

    const kategori = [
        'Semua',
        'Makanan Berat',
        'Roti & Kue',
        'Makanan Sehat',
    ];

    const makananDitampilkan = daftarMakanan.filter((makanan) => {
        const cocokNama = (makanan.nama || '')
            .toLowerCase()
            .includes(kataKunci.toLowerCase());

        const cocokKategori =
            kategoriAktif === 'Semua' ||
            makanan.kategori === kategoriAktif;

        return cocokNama && cocokKategori;
    });

    return (
        <main className="home-page">
            <Navbar />

            <section className="home-hero">
                <div className="home-hero-content">
                    <span className="home-eyebrow">
                        ♻️ Belanja hemat, kurangi limbah
                    </span>

                    <h1>
                        Makanan enak,
                        <br />
                        harga lebih <span>hemat.</span>
                    </h1>

                    <p>
                        Temukan makanan berkualitas dengan harga spesial
                        sekaligus bantu mengurangi makanan terbuang.
                    </p>

                    <a href="#daftar-makanan" className="home-hero-button">
                        Jelajahi Makanan →
                    </a>
                </div>

                <div className="home-hero-illustration" aria-hidden="true">
                    <span>🥗</span>
                    <span>🥐</span>
                    <span>🍱</span>
                    <div className="home-hero-badge">
                        Hemat hingga 50%
                    </div>
                </div>
            </section>
            <section className="home-ai-section">
                <div className="home-section-heading">
                    <div>
                        <span className="home-section-label">
                            ✨ REKOMENDASI CERDAS
                        </span>
                        <h2>Rekomendasi AI untukmu</h2>
                        <p>
                            Pilihan makanan hemat yang dipilih oleh ReBite AI.
                        </p>
                    </div>
                </div>

                {loadingAI ? (
                    <p role="status">AI sedang memilih makanan terbaik...</p>
                ) : errorAI ? (
                    <p role="alert">{errorAI}</p>
                ) : rekomendasiAI.length === 0 ? (
                    <p className="home-empty">
                        Belum ada rekomendasi makanan saat ini.
                    </p>
                ) : (
                    <div className="home-food-grid">
                        {rekomendasiAI.map((makanan) => {
                            const gambar =
                                makanan.gambar ||
                                gambarMakanan[makanan.nama] ||
                                '/hero.png';

                            const harga = Number(makanan.harga);
                            const hargaNormal = Number(makanan.hargaNormal);

                            const memilikiDiskon =
                                Number.isFinite(harga) &&
                                Number.isFinite(hargaNormal) &&
                                hargaNormal > harga;

                            const persentaseDiskon = memilikiDiskon
                                ? Math.round(
                                    ((hargaNormal - harga) / hargaNormal) * 100
                                )
                                : 0;

                            return (
                                <article
                                    className="home-food-card"
                                    key={makanan.id}
                                >
                                    <div className="home-food-image">
                                        <img
                                            src={gambar}
                                            alt={makanan.nama}
                                            onError={(event) => {
                                                event.currentTarget.src = '/hero.png';
                                            }}
                                        />

                                        {memilikiDiskon && (
                                            <span className="home-discount">
                                                Hemat {persentaseDiskon}%
                                            </span>
                                        )}
                                    </div>

                                    <div className="home-food-info">
                                        <span className="home-food-category">
                                            {makanan.kategori}
                                        </span>

                                        <h3>{makanan.nama}</h3>

                                        <p className="home-food-location">
                                            {makanan.namaToko}
                                        </p>

                                        <div className="home-food-prices">
                                            {memilikiDiskon && (
                                                <span className="home-original-price">
                                                    {formatRupiah(hargaNormal)}
                                                </span>
                                            )}

                                            <strong>{formatRupiah(harga)}</strong>
                                        </div>

                                        <p className="home-ai-reason">
                                            ✨ {makanan.reason}
                                        </p>

                                        <Link
                                            to={`/detail-makanan?id=${makanan.id}`}
                                            state={{ makanan }}
                                            className="home-detail-button"
                                        >
                                            Lihat Detail
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
            <section className="home-food-section" id="daftar-makanan">
                <div className="home-section-heading">
                    <div>
                        <span className="home-section-label">
                            PILIHAN HARI INI
                        </span>
                        <h2>Temukan makananmu</h2>
                        <p>
                            Makanan favorit dengan harga yang lebih bersahabat.
                        </p>
                    </div>
                </div>

                <label className="home-search">
                    <span aria-hidden="true">⌕</span>
                    <input
                        type="search"
                        placeholder="Cari makanan favoritmu..."
                        value={kataKunci}
                        onChange={(event) => setKataKunci(event.target.value)}
                        aria-label="Cari makanan"
                    />
                </label>

                <div className="home-categories" aria-label="Filter kategori">
                    {kategori.map((item) => (
                        <button
                            key={item}
                            type="button"
                            className={
                                kategoriAktif === item
                                    ? 'home-category active'
                                    : 'home-category'
                            }
                            onClick={() => setKategoriAktif(item)}
                            aria-pressed={kategoriAktif === item}
                        >
                            {item}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <p role="status">Memuat daftar makanan...</p>
                ) : error ? (
                    <div role="alert">
                        <p>{error}</p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                        >
                            Coba Lagi
                        </button>
                    </div>
                ) : (
                    <div className="home-food-grid">
                        {makananDitampilkan.map((makanan) => {
                            const gambar =
                                makanan.gambar ||
                                gambarMakanan[makanan.nama] ||
                                '/hero.png';

                            const harga = Number(makanan.harga);
                            const hargaNormal = Number(makanan.hargaNormal);

                            const memilikiDiskon =
                                Number.isFinite(harga) &&
                                Number.isFinite(hargaNormal) &&
                                hargaNormal > harga &&
                                harga >= 0;

                            const persentaseDiskon = memilikiDiskon
                                ? Math.round(
                                    ((hargaNormal - harga) / hargaNormal) * 100
                                )
                                : 0;

                            const tersedia =
                                makanan.isAvailable &&
                                Number(makanan.stok) > 0;

                            return (
                                <article
                                    className="home-food-card"
                                    key={makanan.id}
                                >
                                    <div className="home-food-image">
                                        <img
                                            src={gambar}
                                            alt={makanan.nama}
                                            onError={(event) => {
                                                event.currentTarget.src = '/hero.png';
                                            }}
                                        />

                                        {memilikiDiskon && (
                                            <span className="home-discount">
                                                Hemat {persentaseDiskon}%
                                            </span>
                                        )}

                                        {!tersedia && (
                                            <span className="home-discount">
                                                Stok Habis
                                            </span>
                                        )}
                                    </div>

                                    <div className="home-food-info">
                                        <span className="home-food-category">
                                            {makanan.kategori}
                                        </span>

                                        <h3>{makanan.nama}</h3>

                                        <p className="home-food-location">
                                            {makanan.alamatToko ||
                                                'Lokasi belum tersedia'}
                                        </p>

                                        <div className="home-food-prices">
                                            {memilikiDiskon && (
                                                <span className="home-original-price">
                                                    {formatRupiah(hargaNormal)}
                                                </span>
                                            )}

                                            <strong>
                                                {formatRupiah(harga)}
                                            </strong>
                                        </div>

                                        <Link
                                            to={`/detail-makanan?id=${makanan.id}`}
                                            state={{ makanan }}
                                            className="home-detail-button"
                                        >
                                            Lihat Detail
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {!loading && !error && makananDitampilkan.length === 0 && (
                    <p className="home-empty">
                        Makanan tidak ditemukan. Coba kata kunci lain.
                    </p>
                )}
            </section>

            <footer className="home-footer">
                <a href="/" className="home-logo">
                    Re<span>Bite</span>
                </a>
                <p>
                    Makan lebih hemat, selamatkan lebih banyak makanan.
                </p>
            </footer>
        </main>
    );
}

export default HomePage;

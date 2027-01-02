import heroImage from '../assets/hero.png';

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/navbar';
import { getDaftarMakanan } from '../services/makananService.js';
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
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        async function ambilMakanan() {
            try {
                setLoading(true);
                setError('');

                const data = await getDaftarMakanan(page, kataKunci, kategoriAktif);
                if (!active) return;
                setDaftarMakanan(previous => page === 1 ? data : [...previous, ...data]);
                setHasMore(data.length === 20);
            } catch (err) {
                if (active) setError(err.message || 'Gagal mengambil data makanan.');
            } finally {
                if (active) setLoading(false);
            }
        }

        const timer = setTimeout(ambilMakanan, kataKunci ? 250 : 0);
        return () => { active = false; clearTimeout(timer); };
    }, [page, kataKunci, kategoriAktif]);

    const diskonTerbesar = daftarMakanan.reduce((terbesar, makanan) => {
        const { hargaNormal, harga, stok } = makanan;
        if (stok < 1 || !hargaNormal || harga >= hargaNormal) return terbesar;
        return Math.max(terbesar, Math.round((hargaNormal - harga) / hargaNormal * 100));
    }, 0);

    const kategori = [
        'Semua',
        'Makanan Berat',
        'Roti & Kue',
        'Makanan Sehat',
    ];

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
                        {diskonTerbesar ? `Hemat hingga ${diskonTerbesar}%` : 'Makanan surplus'}
                    </div>
                </div>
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
                        onChange={(event) => { setPage(1); setKataKunci(event.target.value); }}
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
                            onClick={() => { setPage(1); setKategoriAktif(item); }}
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
                        {daftarMakanan.map((makanan) => {
                            const gambar =
                                makanan.gambar ||
                                gambarMakanan[makanan.nama] ||
                                heroImage;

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
                                                event.currentTarget.src = heroImage;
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

                {!loading && !error && daftarMakanan.length === 0 && (
                    <p className="home-empty">
                        Makanan tidak ditemukan. Coba kata kunci lain.
                    </p>
                )}
                {hasMore && !loading && !error && (
                    <button className="home-detail-button" onClick={() => setPage(page + 1)}>Muat lebih banyak</button>
                )}
            </section>

            <footer className="home-footer">
                <Link to="/beranda" className="home-logo">
                    Re<span>Bite</span>
                </Link>
                <p>
                    Makan lebih hemat, selamatkan lebih banyak makanan.
                </p>
            </footer>
        </main>
    );
}

export default HomePage;

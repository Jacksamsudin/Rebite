import { rincianPesanan } from '../services/checkout';
import heroImage from '../assets/hero.png';

import { Link } from 'react-router-dom';
import { requestApi } from '../services/api';
import { useState, useEffect } from 'react';
import Navbar from '../components/navbar';
import '../styles/RiwayatPesanan.css';

import nasiAyam from '../assets/nasi-ayam.jpeg';
import paketBento from '../assets/Paket bento.jpeg';
import rotiPastri from '../assets/Roti dan pastri.jpeg';
import saladBuah from '../assets/Salad Buah.jpeg';

const gambarMakananFallback = {
  'Nasi Ayam': nasiAyam,
  'Paket Bento': paketBento,
  'Roti dan Pastry': rotiPastri,
  'Salad Buah': saladBuah,
};

const formatRupiah = (harga) => {
  return `Rp ${Number(harga || 0).toLocaleString('id-ID')}`;
};

const getGambarMakanan = (item) => {
  return (
    item.gambar ||
    gambarMakananFallback[item.nama] ||
    heroImage
  );
};

const RiwayatPesanan = () => {
  const [pesananList, setPesananList] = useState([]);
  const [selectedPesanan, setSelectedPesanan] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [aiStats, setAiStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [page,setPage] = useState(1);
  const [hasMore,setHasMore] = useState(false);
  const [revision,setRevision] = useState(0);
  const [source,setSource] = useState('');

  const mapBackendOrder = (order) => ({
    id: `RB-${order.id}`,
    rawId: order.id,
    tanggal: new Date(order.createdAt).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    status: order.status,

    items: (order.items || []).map((item) => ({
      nama: item.namaProduk,
      porsi: item.jumlah,
      harga: item.subtotal,
      hargaSatuan: item.hargaSatuan,
      gambar:
        item.product?.gambar ||
        gambarMakananFallback[item.namaProduk] ||
        heroImage,
    })),

    ...rincianPesanan(order),
    total: order.totalHarga,
    storeName: order.items?.[0]?.product?.namaToko,
    pickupAddress: order.items?.[0]?.product?.alamatToko,
    ticketId: order.ticket?.id,
  });

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({page,limit:10});
    if (statusFilter) query.set('status',statusFilter);
    requestApi(`/order-history/me?${query}`)
      .then(result => {
        if (!active) return;
        setErrorMessage('');
        setPesananList(result.data.map(mapBackendOrder));
        setHasMore(result.hasMore);
      })
      .catch(error => {
        if (!active) return;
        setPesananList([]);
        setHasMore(false);
        setErrorMessage(error.message);
      })
      .finally(() => { if(active) setIsLoading(false); });
    return () => { active = false; };
  }, [page, statusFilter, revision]);

  useEffect(() => {
    let active = true;
    requestApi('/order-history/me/ai-summary')
      .then(result => {
        if (!active) return;
        setAiSummary(result.aiSummary);
        setSource(result.source);
        setAiStats(result.stats);
      })
      .catch(() => { if (active) setAiSummary(''); });
    return () => { active = false; };
  }, []);

  const handleCancelOrder = async (pesanan) => {
    try {
      await requestApi(`/order-history/${pesanan.rawId}/cancel`, 'PATCH');
      setSelectedPesanan(null);
      setPage(1);
      setIsLoading(true);
      setRevision(value => value + 1);
    } catch (error) {
      alert(error.message);
    }
  };

  const formatStatusLabel = (status) => {
    const map = {
      PENDING: 'Menunggu Pengambilan',
      PAID: 'Sudah Dibayar',
      COMPLETED: 'Selesai',
      CANCELLED: 'Dibatalkan',
    };

    return map[status?.toUpperCase()] || status;
  };

  const getStatusClass = (status) => {
    const normalized = status?.toLowerCase() || '';

    if (
      normalized.includes('pending') ||
      normalized.includes('paid') ||
      normalized.includes('menunggu') ||
      normalized.includes('siap')
    ) {
      return 'status-proses';
    }

    if (
      normalized.includes('completed') ||
      normalized.includes('selesai')
    ) {
      return 'status-selesai';
    }

    return 'status-dibatalkan';
  };

  return (
    <>
      <Navbar />

      <div className="riwayat-container">
        <div className="riwayat-top-bar">
          <h1 className="riwayat-title">Riwayat Pesanan</h1>

          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={(event) => { setIsLoading(true); setPage(1); setStatusFilter(event.target.value); }}
            aria-label="Filter status pesanan"
          >
            <option value="">Semua Status</option>
            <option value="PENDING">
              Menunggu Pengambilan (PENDING)
            </option>
            <option value="PAID">Sudah Dibayar (PAID)</option>
            <option value="COMPLETED">Selesai (COMPLETED)</option>
            <option value="CANCELLED">Dibatalkan (CANCELLED)</option>
          </select>
        </div>

        {/* AI FOOD RESCUE IMPACT */}
        {aiSummary && (
          <div className="ai-summary-card">
            <div className="ai-summary-header">
              <span>{source === 'ai' ? '✨ AI Food Rescue Impact' : 'Ringkasan transaksi (tanpa AI)'}</span>

              {aiStats && (
                <small>
                  {aiStats.totalPortions} Porsi Diselamatkan •{' '}
                  {aiStats.totalOrders} Transaksi
                </small>
              )}
            </div>

            <p className="ai-summary-text">{aiSummary}</p>
          </div>
        )}

        {errorMessage && (
          <p className="riwayat-alert">{errorMessage}</p>
        )}

        {isLoading ? (
          <p className="riwayat-empty">
            Memuat riwayat pesanan...
          </p>
        ) : pesananList.length === 0 ? (
          <p className="riwayat-empty">
            Belum ada riwayat pesanan untuk filter ini.
          </p>
        ) : (
          <div className="riwayat-list">
            {pesananList.map((pesanan) => (
              <div key={pesanan.id} className="pesanan-card">
                <div className="pesanan-header">
                  <span className="pesanan-id">
                    ID: {pesanan.id}
                  </span>

                  <span
                    className={`status-badge ${getStatusClass(
                      pesanan.status
                    )}`}
                  >
                    {formatStatusLabel(pesanan.status)}
                  </span>
                </div>

                <p className="pesanan-tanggal">
                  {pesanan.tanggal}
                </p>

                <div className="pesanan-body">
                  {pesanan.items.map((item, idx) => (
                    <div key={idx} className="pesanan-item">
                      <div className="pesanan-item-info">
                        <img
                          src={getGambarMakanan(item)}
                          alt={item.nama}
                          className="pesanan-item-image"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = heroImage;
                          }}
                        />

                        <div className="pesanan-item-name">
                          <strong>{item.nama}</strong>
                          <small>Jumlah: {item.porsi} porsi</small>
                        </div>
                      </div>

                      <span className="pesanan-item-price">
                        {formatRupiah(item.harga)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pesanan-footer">
                  <div className="total-harga">
                    <span>Total Pesanan: </span>
                    <strong>{formatRupiah(pesanan.total)}</strong>
                  </div>

                  {(pesanan.ticketId || pesanan.status === 'PAID') && (
                    <Link className="btn-detail" to={pesanan.ticketId
                      ? `/order-ticket?ticketId=${pesanan.ticketId}`
                      : `/order-ticket?orderId=${pesanan.rawId}`}>Lihat Tiket</Link>
                  )}
                  <button
                    className="btn-detail"
                    onClick={() => setSelectedPesanan(pesanan)}
                  >
                    Lihat Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {!isLoading && (page > 1 || hasMore) && (
          <nav className="pesanan-footer" aria-label="Halaman riwayat">
            <button className="btn-detail" disabled={page === 1} onClick={() => { setIsLoading(true); setPage(page - 1); }}>Sebelumnya</button>
            <span>Halaman {page}</span>
            <button className="btn-detail" disabled={!hasMore} onClick={() => { setIsLoading(true); setPage(page + 1); }}>Berikutnya</button>
          </nav>
        )}
      </div>

      {/* MODAL DETAIL PESANAN */}
      {selectedPesanan && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedPesanan(null)}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Detail Pesanan</h2>

              <button
                className="btn-close"
                onClick={() => setSelectedPesanan(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="modal-info-group">
                <span className="info-label">ID Pesanan</span>
                <strong>
                  {selectedPesanan.id}
                </strong>
              </div>

              <div className="modal-info-group">
                <span className="info-label">Status</span>

                <span
                  className={`status-badge ${getStatusClass(
                    selectedPesanan.status
                  )}`}
                >
                  {formatStatusLabel(selectedPesanan.status)}
                </span>
              </div>

              <div className="modal-info-group">
                <span className="info-label">
                  Tanggal Transaksi
                </span>
                <p>{selectedPesanan.tanggal}</p>
              </div>

              <div className="modal-divider" />

              <div className="modal-info-group">
                <span className="info-label">
                  Lokasi Pengambilan
                </span>

                <p>
                  <strong>{selectedPesanan.storeName}</strong>
                </p>

                <p>{selectedPesanan.pickupAddress}</p>

              </div>

              <div className="modal-divider" />

              <div className="modal-info-group">
                <span className="info-label">
                  Rincian Pembayaran
                </span>

                {selectedPesanan.items.map((item, idx) => (
                  <div key={idx} className="modal-item-row">
                    <div className="modal-item-info">
                      <img
                        src={getGambarMakanan(item)}
                        alt={item.nama}
                        className="modal-item-image"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = heroImage;
                        }}
                      />

                      <span>
                        {item.nama} (x{item.porsi})
                      </span>
                    </div>

                    <span>{formatRupiah(item.harga)}</span>
                  </div>
                ))}

                {!!selectedPesanan.adjustment && (
                  <div className="modal-item-row fee-text">
                    <span>Penyesuaian total</span>
                    <span>{formatRupiah(selectedPesanan.adjustment)}</span>
                  </div>
                )}
                {selectedPesanan.serviceFee > 0 && (
                  <div className="modal-item-row fee-text">
                    <span>Biaya Layanan</span>
                    <span>
                      {formatRupiah(selectedPesanan.serviceFee)}
                    </span>
                  </div>
                )}

                {selectedPesanan.discount > 0 && (
                  <div className="modal-item-row discount-text">
                    <span>Diskon Promo</span>
                    <span>
                      -{formatRupiah(selectedPesanan.discount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="modal-divider" />

              <div className="modal-total-row">
                <span>Total Pembayaran</span>
                <strong>
                  {formatRupiah(selectedPesanan.total)}
                </strong>
              </div>
            </div>

            <div className="modal-footer" style={{ gap: '10px' }}>
              {selectedPesanan.status?.toUpperCase() ===
                  'PENDING' && (
                  <button
                    className="btn-cancel-order"
                    onClick={() =>
                      handleCancelOrder(selectedPesanan)
                    }
                  >
                    Batalkan Pesanan
                  </button>
                )}

              <button
                className="btn-close-modal"
                onClick={() => setSelectedPesanan(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default RiwayatPesanan;

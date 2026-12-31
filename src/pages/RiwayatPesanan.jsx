
import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/navbar';
import '../styles/RiwayatPesanan.css';

import nasiAyam from '../assets/nasi-ayam.jpeg';
import paketBento from '../assets/Paket bento.jpeg';
import rotiPastri from '../assets/Roti dan pastri.jpeg';
import saladBuah from '../assets/Salad Buah.jpeg';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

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
    '/hero.png'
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

  const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
  const userId = storedUser?.id || 1;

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
        '/hero.png',
    })),

    serviceFee: 0,
    discount: 0,
    total: order.totalHarga,
    storeName: order.items?.[0]?.product?.namaToko || 'Warung ReBite',
    pickupAddress:
      order.items?.[0]?.product?.alamatToko ||
      'Bojongsoang, Bandung',
    pickupTime: '16.00–19.00 WIB',
    ticketCode: order.ticket?.kode || null,
    isFromBackend: true,
  });

  const fetchOrdersAndAiSummary = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const queryParam = statusFilter
        ? `?status=${encodeURIComponent(statusFilter)}`
        : '';

      const [ordersRes, aiRes] = await Promise.all([
        fetch(
          `${API_BASE_URL}/order-history/user/${userId}${queryParam}`
        ),
        fetch(
          `${API_BASE_URL}/order-history/user/${userId}/ai-summary`
        ),
      ]);

      if (!ordersRes.ok) {
        throw new Error(
          `Gagal memuat riwayat pesanan (Status: ${ordersRes.status})`
        );
      }

      const ordersJson = await ordersRes.json();

      const backendOrders = (ordersJson.data || []).map(
        mapBackendOrder
      );

      const savedLocalOrders = JSON.parse(
        localStorage.getItem('rebite_orders') || '[]'
      );

      const filteredLocal = statusFilter
        ? savedLocalOrders.filter(
            (order) => order.status?.toUpperCase() === statusFilter
          )
        : savedLocalOrders;

      setPesananList([...backendOrders, ...filteredLocal]);

      if (aiRes.ok) {
        const aiJson = await aiRes.json();
        setAiSummary(aiJson.aiSummary || '');
        setAiStats(aiJson.stats || null);
      }
    } catch (err) {
      setErrorMessage(
        'Tidak dapat terhubung ke server backend. Menampilkan data lokal.'
      );

      const savedLocalOrders = JSON.parse(
        localStorage.getItem('rebite_orders') || '[]'
      );

      setPesananList(
        statusFilter
          ? savedLocalOrders.filter(
              (order) => order.status?.toUpperCase() === statusFilter
            )
          : savedLocalOrders
      );
    } finally {
      setIsLoading(false);
    }
  }, [userId, statusFilter]);

  useEffect(() => {
    fetchOrdersAndAiSummary();
  }, [fetchOrdersAndAiSummary]);

  const handleCancelOrder = async (pesanan) => {
    if (!pesanan.isFromBackend) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/order-history/${pesanan.rawId}/cancel`,
        { method: 'PATCH' }
      );

      if (!res.ok) {
        const errData = await res.json();
        alert(errData.message || 'Gagal membatalkan pesanan');
        return;
      }

      setSelectedPesanan(null);
      fetchOrdersAndAiSummary();
    } catch {
      alert('Terjadi kesalahan jaringan saat membatalkan pesanan.');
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
            onChange={(event) => setStatusFilter(event.target.value)}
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
              <span>✨ AI Food Rescue Impact</span>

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
                            event.currentTarget.src = '/hero.png';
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
                  {selectedPesanan.ticketCode
                    ? ` (Tiket: ${selectedPesanan.ticketCode})`
                    : ''}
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

                <p className="time-text">
                  Waktu: {selectedPesanan.pickupTime}
                </p>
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
                          event.currentTarget.src = '/hero.png';
                        }}
                      />

                      <span>
                        {item.nama} (x{item.porsi})
                      </span>
                    </div>

                    <span>{formatRupiah(item.harga)}</span>
                  </div>
                ))}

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
              {selectedPesanan.isFromBackend &&
                selectedPesanan.status?.toUpperCase() ===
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

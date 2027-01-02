import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { requestApi } from '../services/api';
import '../styles/OrderTicket.css';

function OrderTicket() {
    const [params] = useSearchParams();
    return <TicketContent key={params.toString()} orderId={Number(params.get('orderId'))} ticketId={Number(params.get('ticketId'))} />;
}

function TicketContent({ orderId, ticketId }) {
    const navigate = useNavigate();
    const [ticket, setTicket] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        async function loadTicket() {
            if (Number.isSafeInteger(ticketId) && ticketId > 0) {
                return requestApi(`/tickets/${ticketId}`);
            }
            if (Number.isSafeInteger(orderId) && orderId > 0) {
                return requestApi('/tickets', 'POST', { orderId });
            }
            throw new Error('Pilih pesanan melalui riwayat untuk membuka tiket.');
        }
        loadTicket().then(data => {
            if (active) setTicket(data);
        }).catch(err => {
            if (active) setError(err.message);
        });
        return () => { active = false; };
    }, [ticketId, orderId]);

    if (!ticket) return (
        <main className="ticket-page">
            <div className="ticket-container">
                <p role="status">{error || 'Memuat tiket...'}</p>
                <Link to="/riwayat-pesanan">Lihat Riwayat Pesanan</Link>
            </div>
        </main>
    );
    const order = ticket.order;
    const store = order.items[0]?.product;
    const canClaim = ticket.status === 'ACTIVE' && order.status === 'PAID';

    function formatRupiah(price) {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(price);
    }

    return (
        <main className="ticket-page">
            <div className="ticket-container">

                <div
                    className="ticket-success-icon"
                    aria-hidden="true"
                >
                    ✓
                </div>

                <p className="ticket-eyebrow">
                    ORDER SUCCESSFUL
                </p>

                <h1>Pesanan Berhasil!</h1>

                <p className="ticket-description">
                    {canClaim ? 'Tunjukkan QR Code ini kepada staf gerai saat mengambil makananmu.' : 'Tiket ini tidak dapat diklaim lagi.'}
                </p>

                <section
                    className="ticket-card"
                    aria-label="Tiket pesanan"
                >
                    <div className="ticket-header">
                        <div>
                            <span className="ticket-brand">
                                ReBite
                            </span>

                            <p>Food Rescue Ticket</p>
                        </div>

                        <span className="ticket-status">
                            {ticket.status}
                        </span>
                    </div>

                    <div className="ticket-product">
                        <div>
                            {order.items.map(item => (
                                <div key={item.id}>
                                    <h2>{item.namaProduk}</h2>
                                    <p>{item.product?.namaToko}</p>
                                    <p>{item.jumlah} porsi</p>
                                </div>
                            ))}
                        </div>

                        <strong>
                            {formatRupiah(order.totalHarga)}
                        </strong>
                    </div>

                    {canClaim && <div className="ticket-qr">
                        <img
                            src={ticket.qrCode}
                            alt={`QR Code klaim pesanan ${order.id}`}
                            width="190"
                            height="190"
                        />

                        <p>KODE KLAIM</p>
                        <h3 style={{ overflowWrap: 'anywhere' }}>{ticket.kode}</h3>

                        <p className="ticket-qr-note">
                            Simpan kode ini untuk proses pengambilan.
                        </p>
                    </div>}

                    <div className="ticket-divider" />

                    <div className="ticket-info">
                        <div>
                            <span>Lokasi pengambilan</span>
                            <strong>{store?.alamatToko || 'Alamat belum tersedia'}</strong>
                        </div>

                        <div>
                            <span>Nomor pesanan</span>
                            <strong>RB-{order.id}</strong>
                        </div>
                    </div>
                </section>

                <div className="ticket-actions" style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                    <button
                        type="button"
                        className="ticket-print-button"
                        onClick={() => window.print()}
                    >
                        Cetak Tiket
                    </button>
                    <button
                        type="button"
                        className="ticket-print-button"
                        style={{ backgroundColor: '#176B45' }}
                        onClick={() => navigate('/riwayat-pesanan')}
                    >
                        Lihat Riwayat Pesanan
                    </button>
                </div>
            </div>
        </main>
    );
}

export default OrderTicket;
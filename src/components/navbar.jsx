
import { Link } from 'react-router-dom';
import '../styles/Navbar.css';

function Navbar() {
  function handleLogout() {
    // Menghapus token autentikasi
    sessionStorage.removeItem('rebite_token');

    // Menghapus informasi pengguna
    sessionStorage.removeItem('rebite_user');
  }

  return (
    <header className="navbar">
      <Link to="/beranda" className="navbar-logo">
        ReBite
      </Link>

      <nav className="navbar-menu" aria-label="Navigasi utama">
        <Link to="/beranda">Beranda</Link>
        <Link to="/riwayat-pesanan">Pesanan</Link>
        <Link to="/profil">Profil</Link>

        <Link to="/login" onClick={handleLogout}>
          Keluar
        </Link>
      </nav>
    </header>
  );
}

export default Navbar;

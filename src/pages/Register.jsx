
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../services/authService';
import '../styles/Login.css';

function Register() {
  const navigate = useNavigate();

  const [pesanError, setPesanError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setPesanError('');

    const formData = new FormData(event.target);

    const nama = formData.get('nama')?.trim();
    const email = formData.get('email')?.trim();
    const telepon = formData.get('telepon')?.trim();
    const password = formData.get('password');
    const konfirmasiPassword = formData.get('konfirmasiPassword');

    if (!nama || !email || !password || !konfirmasiPassword) {
      setPesanError('Mohon lengkapi semua data wajib.');
      return;
    }

    if (nama.length < 2 || nama.length > 100) {
      setPesanError('Nama harus terdiri dari 2 sampai 100 karakter.');
      return;
    }

    if (password.length < 8) {
      setPesanError('Password minimal 8 karakter.');
      return;
    }

    if (password.length > 72) {
      setPesanError('Password maksimal 72 karakter.');
      return;
    }

    if (password !== konfirmasiPassword) {
      setPesanError('Konfirmasi password tidak cocok.');
      return;
    }

    if (telepon && !/^\d{8,15}$/.test(telepon)) {
      setPesanError('Nomor telepon harus 8 sampai 15 digit angka.');
      return;
    }

    try {
      setIsLoading(true);

      const data = await registerUser(
        nama,
        email,
        telepon,
        password,
      );

      sessionStorage.setItem('rebite_token', data.accessToken);
      sessionStorage.setItem(
        'rebite_user',
        JSON.stringify(data.user),
      );

      navigate('/beranda', { replace: true });
    } catch (error) {
      setPesanError(
        error.message || 'Registrasi gagal. Silakan coba kembali.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1 className="login-title">
          Buat Akun ReBite
        </h1>

        <p className="login-description">
          Daftar sekarang dan mulai selamatkan makanan bersama ReBite.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          {pesanError && (
            <p className="login-error" role="alert">
              {pesanError}
            </p>
          )}

          <div className="login-field">
            <label htmlFor="nama">Nama Lengkap</label>
            <input
              type="text"
              id="nama"
              name="nama"
              placeholder="Masukkan nama lengkap"
              autoComplete="name"
              minLength={2}
              maxLength={100}
              required
              disabled={isLoading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="Masukkan email kamu"
              autoComplete="email"
              maxLength={150}
              required
              disabled={isLoading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="telepon">Nomor Telepon</label>
            <input
              type="tel"
              id="telepon"
              name="telepon"
              placeholder="Contoh: 081234567890"
              autoComplete="tel"
              pattern="[0-9]{8,15}"
              disabled={isLoading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              disabled={isLoading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="konfirmasiPassword">
              Konfirmasi Password
            </label>
            <input
              type="password"
              id="konfirmasiPassword"
              name="konfirmasiPassword"
              placeholder="Ulangi password kamu"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={isLoading}
          >
            {isLoading ? 'Mendaftarkan...' : 'Daftar'}
          </button>

          <p className="login-register">
            Sudah punya akun? <Link to="/login">Masuk di sini</Link>
          </p>
        </form>
      </section>
    </main>
  );
}

export default Register;

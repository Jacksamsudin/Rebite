
import { useState } from 'react';
import { loginUser } from '../services/authService';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/Login.css';

function Login() {
  const navigate = useNavigate();

  const [pesanError, setPesanError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setPesanError('');

    const formData = new FormData(event.target);
    const email = formData.get('email')?.trim();
    const password = formData.get('password');

    if (!email || !password) {
      setPesanError('Email dan password wajib diisi.');
      return;
    }

    try {
      setIsLoading(true);


      const data = await loginUser(email, password);


      sessionStorage.setItem('rebite_token', data.accessToken);


      sessionStorage.setItem(
        'rebite_user',
        JSON.stringify(data.user),
      );


      navigate('/beranda', { replace: true });
    } catch (error) {
      setPesanError(
        error.message || 'Login gagal. Silakan coba kembali.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1 className="login-title">
          Selamat Datang di ReBite
        </h1>

        <p className="login-description">
          Masuk ke akun kamu untuk melanjutkan.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          {pesanError && (
            <p className="login-error" role="alert">
              {pesanError}
            </p>
          )}

          <div className="login-field">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="Masukkan email kamu"
              autoComplete="email"
              required
              disabled={isLoading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Masukkan password kamu"
              autoComplete="current-password"
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={isLoading}
          >
            {isLoading ? 'Sedang masuk...' : 'Masuk'}
          </button>

          <p className="login-register">
            Belum punya akun? <Link to="/register">Daftar di sini</Link>
          </p>
        </form>
      </section>
    </main>
  );
}

export default Login;

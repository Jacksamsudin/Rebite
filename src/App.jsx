
import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import Register from './pages/Register';
import Login from './pages/Login';
import CheckoutPage from './pages/CheckoutPage';
import OrderTicket from './pages/OrderTicket';
import ProfilePage from './pages/ProfilePage';
import RiwayatPesanan from './pages/RiwayatPesanan';
import HomePage from './pages/HomePage';
import DetailMakanan from './pages/DetailMakanan';

import { getCurrentUser } from './services/authService';


function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem('rebite_token');
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    if (!token) return;

    let active = true;

    getCurrentUser(token)
      .then((user) => {
        if (!active) return;

        const savedUser = JSON.parse(
          sessionStorage.getItem('rebite_user') || '{}'
        );

        sessionStorage.setItem(
          'rebite_user',
          JSON.stringify({ ...savedUser, ...user })
        );

        setStatus('authorized');
      })
      .catch(() => {
        if (!active) return;

        sessionStorage.removeItem('rebite_token');
        sessionStorage.removeItem('rebite_user');

        setStatus('unauthorized');
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (status === 'checking') {
    return <p>Memeriksa sesi pengguna...</p>;
  }

  if (status === 'unauthorized') {
    return <Navigate to="/login" replace />;
  }

  return children;
}


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/beranda"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/detail-makanan"
          element={
            <ProtectedRoute>
              <DetailMakanan />
            </ProtectedRoute>
          }
        />

        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/order-ticket"
          element={
            <ProtectedRoute>
              <OrderTicket />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profil"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/riwayat-pesanan"
          element={
            <ProtectedRoute>
              <RiwayatPesanan />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

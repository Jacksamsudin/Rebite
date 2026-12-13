import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import defaultAvatar from '../assets/default-avatar.png';
import Navbar from '../components/navbar';
import {
  clearToken,
  getAvatar,
  getProfile,
  isBackendMode,
  saveAvatar,
  updateProfile,
} from '../services/profileService';
import '../styles/ProfilePage.css';

const translations = {
  id: {
    title: 'Profil Saya',
    description: 'Kelola informasi akun ReBite kamu.',
    edit: 'Edit Profil',
    settings: 'Pengaturan',
    language: 'Bahasa',
    languageDescription: 'Pilih bahasa yang ingin kamu gunakan.',
    indonesian: 'Bahasa Indonesia',
    english: 'English',
    editTitle: 'Edit Informasi Profil',
    name: 'Nama Lengkap',
    email: 'Email',
    phone: 'Nomor Telepon',
    cancel: 'Batal',
    save: 'Simpan',
    saving: 'Menyimpan...',
    nameRequired: 'Nama lengkap wajib diisi.',
    emailRequired: 'Email wajib diisi.',
    emailInvalid: 'Format email tidak valid.',
    phoneRequired: 'Nomor telepon wajib diisi.',
    phoneInvalid: 'Nomor telepon hanya boleh berisi angka.',
    avatarAlt: 'Foto profil pengguna',
    accessibility: 'Aksesibilitas',
    textSize: 'Ukuran Teks',
    textSizeDescription: 'Sesuaikan ukuran teks agar lebih mudah dibaca.',
    normal: 'Normal',
    large: 'Besar',
    extraLarge: 'Ekstra Besar',
    profilePhoto: 'Foto Profil',
    imageHint: 'Format gambar, maksimal 2MB.',
    invalidImage: 'Pilih gambar yang valid.',
    imageTooLarge: 'Ukuran foto maksimal 2MB.',
    imageReadError: 'Gagal membaca gambar. Coba pilih gambar lain.',
    loading: 'Memuat profil...',
    loadFailed: 'Gagal memuat profil.',
    retry: 'Coba lagi',
    saveFailed: 'Gagal menyimpan profil.',
    sessionExpired: 'Sesi kamu berakhir. Silakan masuk lagi.',
    loginAgain: 'Masuk lagi',
    backendMode: 'Terhubung ke server',
    demoMode: 'Mode demo (data lokal)',
  },
  en: {
    title: 'My Profile',
    description: 'Manage your ReBite account information.',
    edit: 'Edit Profile',
    settings: 'Settings',
    language: 'Language',
    languageDescription: 'Choose your preferred language.',
    indonesian: 'Indonesian',
    english: 'English',
    editTitle: 'Edit Profile Information',
    name: 'Full Name',
    email: 'Email',
    phone: 'Phone Number',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving...',
    nameRequired: 'Full name is required.',
    emailRequired: 'Email is required.',
    emailInvalid: 'Please enter a valid email address.',
    phoneRequired: 'Phone number is required.',
    phoneInvalid: 'Phone number must contain digits only.',
    avatarAlt: 'User profile photo',
    accessibility: 'Accessibility',
    textSize: 'Text Size',
    textSizeDescription: 'Adjust the text size for easier reading.',
    normal: 'Normal',
    large: 'Large',
    extraLarge: 'Extra Large',
    profilePhoto: 'Profile Photo',
    imageHint: 'Image files only, maximum 2MB.',
    invalidImage: 'Please select a valid image.',
    imageTooLarge: 'Photo size must not exceed 2MB.',
    imageReadError: 'Failed to read image. Please try another image.',
    loading: 'Loading profile...',
    loadFailed: 'Failed to load profile.',
    retry: 'Try again',
    saveFailed: 'Failed to save profile.',
    sessionExpired: 'Your session has ended. Please sign in again.',
    loginAgain: 'Sign in again',
    backendMode: 'Connected to server',
    demoMode: 'Demo mode (local data)',
  },
};

const EMPTY_PROFILE = {
  id: null,
  nama: '',
  email: '',
  telepon: '',
  foto: null,
};

function ProfilePage() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    telepon: '',
  });
  const [avatar, setAvatar] = useState(() => getAvatar() || defaultAvatar);
  const [draftAvatar, setDraftAvatar] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [connected] = useState(() => isBackendMode());
  const [reloadKey, setReloadKey] = useState(0);

  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('rebite-language') || 'id';
  });

  const [textSize, setTextSize] = useState(() => {
    return localStorage.getItem('rebite-text-size') || 'normal';
  });

  const fileInputRef = useRef(null);
  const t = translations[language] ?? translations.id;

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    getProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setFormData({
          nama: data.nama,
          email: data.email,
          telepon: data.telepon,
        });
      })
      .catch((error) => {
        if (!active) return;

        if (error.status === 401) {
          clearToken();
          setSessionExpired(true);
        }

        setLoadError(error.message || t.loadFailed);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const handleAvatarChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert(t.invalidImage);
      event.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert(t.imageTooLarge);
      event.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftAvatar(reader.result);
      } else {
        alert(t.imageReadError);
        event.target.value = '';
      }
    };

    reader.onerror = () => {
      alert(t.imageReadError);
      event.target.value = '';
    };

    reader.readAsDataURL(file);
  };

  function validateForm() {
    const newErrors = {};

    if (!formData.nama.trim()) {
      newErrors.nama = t.nameRequired;
    }

    if (!formData.email.trim()) {
      newErrors.email = t.emailRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t.emailInvalid;
    }

    if (!formData.telepon.trim()) {
      newErrors.telepon = t.phoneRequired;
    } else if (!/^\d+$/.test(formData.telepon.trim())) {
      newErrors.telepon = t.phoneInvalid;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  const openEditForm = () => {
    setFormData({
      nama: profile.nama,
      email: profile.email,
      telepon: profile.telepon,
    });
    setErrors({});
    setSaveError('');
    setIsEditing(true);
  };

  const closeEditForm = () => {
    setFormData({
      nama: profile.nama,
      email: profile.email,
      telepon: profile.telepon,
    });
    setDraftAvatar(null);
    setErrors({});
    setSaveError('');
    setIsEditing(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    setSaveError('');

    try {
      const updated = await updateProfile({
        ...profile,
        nama: formData.nama.trim(),
        email: formData.email.trim(),
        telepon: formData.telepon.trim(),
      });

      setProfile(updated);
      setFormData({
        nama: updated.nama,
        email: updated.email,
        telepon: updated.telepon,
      });

      if (draftAvatar) {
        saveAvatar(draftAvatar);
        setAvatar(draftAvatar);
      }

      setDraftAvatar(null);
      setIsEditing(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      if (error.status === 401) {
        clearToken();
        setSessionExpired(true);
      }

      setSaveError(error.message || t.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className={`profile-page text-size-${textSize}`}>
        <h1>{t.title}</h1>
        <p>{t.description}</p>

        <span
          className={`profile-mode-badge ${connected ? 'is-connected' : 'is-demo'}`}
        >
          {connected ? t.backendMode : t.demoMode}
        </span>

        {sessionExpired && (
          <div className="profile-alert" role="alert">
            <p>{t.sessionExpired}</p>
            <Link to="/login">{t.loginAgain}</Link>
          </div>
        )}

        {loading ? (
          <p className="profile-status">{t.loading}</p>
        ) : loadError ? (
          <div className="profile-status profile-status-error">
            <p>{loadError}</p>
            <button
              type="button"
              className="profile-retry-button"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              {t.retry}
            </button>
          </div>
        ) : (
          <section className="profile-card">
            <div className="profile-info">
              <img
                src={draftAvatar || avatar}
                alt={t.avatarAlt}
                className="profile-avatar"
              />
              <div className="profile-details">
                <h2>{profile.nama}</h2>
                <p>{profile.email}</p>
                {profile.telepon && <p>{profile.telepon}</p>}
              </div>
            </div>

            <button
              type="button"
              className="profile-edit-button"
              onClick={openEditForm}
            >
              {t.edit}
            </button>
          </section>
        )}

        <section className="profile-settings">
          <h2>{t.settings}</h2>

          <div className="profile-setting-item">
            <div>
              <h3>{t.language}</h3>
              <p>{t.languageDescription}</p>
            </div>

            <select
              value={language}
              onChange={(event) => {
                const selectedLanguage = event.target.value;
                setLanguage(selectedLanguage);
                localStorage.setItem('rebite-language', selectedLanguage);
              }}
              aria-label={t.language}
            >
              <option value="id">{t.indonesian}</option>
              <option value="en">{t.english}</option>
            </select>
          </div>
        </section>

        <section className="profile-settings">
          <h2>{t.accessibility}</h2>

          <div className="profile-setting-item">
            <div>
              <h3>{t.textSize}</h3>
              <p>{t.textSizeDescription}</p>
            </div>

            <select
              value={textSize}
              onChange={(event) => {
                const selectedSize = event.target.value;
                setTextSize(selectedSize);
                localStorage.setItem('rebite-text-size', selectedSize);
              }}
              aria-label={t.textSize}
            >
              <option value="normal">{t.normal}</option>
              <option value="large">{t.large}</option>
              <option value="extra-large">{t.extraLarge}</option>
            </select>
          </div>
        </section>

        {isEditing && !loading && !loadError && (
          <section className="profile-edit-form">
            <h2>{t.editTitle}</h2>

            <div className="profile-form-group">
              <label htmlFor="profile-avatar">{t.profilePhoto}</label>
              <input
                id="profile-avatar"
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
              />
              <p className="profile-hint">{t.imageHint}</p>
            </div>

            <div className="profile-form-group">
              <label htmlFor="profile-name">{t.name}</label>
              <input
                id="profile-name"
                type="text"
                value={formData.nama}
                onChange={(event) =>
                  setFormData({ ...formData, nama: event.target.value })
                }
              />
              {errors.nama && <p className="profile-error">{errors.nama}</p>}
            </div>

            <div className="profile-form-group">
              <label htmlFor="profile-email">{t.email}</label>
              <input
                id="profile-email"
                type="email"
                value={formData.email}
                onChange={(event) =>
                  setFormData({ ...formData, email: event.target.value })
                }
              />
              {errors.email && <p className="profile-error">{errors.email}</p>}
            </div>

            <div className="profile-form-group">
              <label htmlFor="profile-phone">{t.phone}</label>
              <input
                id="profile-phone"
                type="tel"
                value={formData.telepon}
                onChange={(event) =>
                  setFormData({ ...formData, telepon: event.target.value })
                }
              />
              {errors.telepon && (
                <p className="profile-error">{errors.telepon}</p>
              )}
            </div>

            {saveError && (
              <p className="profile-save-error" role="alert">
                {saveError}
              </p>
            )}

            <div className="profile-form-actions">
              <button
                type="button"
                onClick={closeEditForm}
                disabled={saving}
              >
                {t.cancel}
              </button>

              <button type="button" onClick={handleSave} disabled={saving}>
                {saving ? t.saving : t.save}
              </button>
            </div>
          </section>
        )}
      </main>
    </>
  );
}

export default ProfilePage;

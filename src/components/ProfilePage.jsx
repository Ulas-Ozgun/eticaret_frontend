import { useEffect, useState } from "react";
import { changePassword, getMe, persistAuth, updateMe } from "../services/AuthService.js";
import { isLoggedIn } from "../services/session.js";
import "./Auth.css";

function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!isLoggedIn()) return;
    getMe()
      .then((data) => {
        setProfile(data);
        setName(data.name || "");
      })
      .catch(() => setMessage("Profil yüklenemedi."));
  }, []);

  if (!isLoggedIn()) {
    return <p style={{ padding: 30 }}>Profil için giriş yapın.</p>;
  }

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const data = await updateMe(name);
      persistAuth(data);
      setMessage(data.message || "Profil güncellendi.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Profil güncellenemedi.");
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    try {
      const data = await changePassword(passwords.currentPassword, passwords.newPassword);
      setPasswords({ currentPassword: "", newPassword: "" });
      setMessage(data.message || "Şifre güncellendi.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Şifre güncellenemedi.");
    }
  };

  return (
    <div className="auth-container">
      <h2>Profil</h2>
      {profile && (
        <p>
          {profile.email} · {profile.role}
        </p>
      )}
      <form onSubmit={saveProfile}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ad Soyad" />
        <button type="submit">Profili kaydet</button>
      </form>
      <form onSubmit={savePassword}>
        <input
          type="password"
          placeholder="Mevcut şifre"
          value={passwords.currentPassword}
          onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
        />
        <input
          type="password"
          placeholder="Yeni şifre"
          value={passwords.newPassword}
          onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
        />
        <button type="submit">Şifreyi değiştir</button>
      </form>
      <p>{message}</p>
    </div>
  );
}

export default ProfilePage;

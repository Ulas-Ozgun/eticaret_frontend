import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRegisterChallenge, persistAuth, registerUser } from "../services/AuthService";
import "./Auth.css";

function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [accepted, setAccepted] = useState(false);
  const [challenge, setChallenge] = useState({ challengeId: "", question: "" });
  const [answer, setAnswer] = useState("");
  const [website, setWebsite] = useState("");
  const [message, setMessage] = useState("");

  const loadChallenge = async () => {
    try {
      const data = await getRegisterChallenge();
      setChallenge({ challengeId: data.challengeId, question: data.question });
      setAnswer("");
    } catch {
      setMessage("Doğrulama sorusu yüklenemedi. Sayfayı yenileyin.");
    }
  };

  useEffect(() => {
    loadChallenge();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!accepted) {
      setMessage("Kayıt için KVKK metnini okuduğunuzu onaylayın.");
      return;
    }
    try {
      const data = await registerUser(form.name, form.email, form.password, {
        challengeId: challenge.challengeId,
        challengeAnswer: answer,
        website,
      });
      persistAuth(data);
      setMessage("✅ Kayıt başarılı! Hoş geldin " + (data.name || "Kullanıcı"));
      window.location.href = "/";
    } catch (error) {
      setMessage("❌ Kayıt başarısız: " + (error.response?.data?.message || "Hata"));
      loadChallenge();
    }
  };

  return (
    <div className="auth-container">
      <h2>🧾 Kayıt Ol</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="name"
          placeholder="Ad Soyad"
          onChange={handleChange}
          required
        />
        <input
          type="email"
          name="email"
          placeholder="E-posta"
          onChange={handleChange}
          required
        />
        <input
          type="password"
          name="password"
          placeholder="Şifre (en az 8 karakter)"
          onChange={handleChange}
          minLength={8}
          required
        />
        <label className="auth-challenge">
          <span>{challenge.question || "Doğrulama sorusu yükleniyor..."}</span>
          <input
            type="text"
            inputMode="numeric"
            name="challengeAnswer"
            placeholder="Cevap"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            required
          />
        </label>
        <input
          className="auth-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          aria-hidden="true"
        />
        <label className="auth-check">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
          />
          <span>
            <Link to="/kvkk">KVKK Aydınlatma Metni</Link>’ni okudum. Bu demo sitede
            gerçek telefon ve adres kullanmayacağımı biliyorum.
          </span>
        </label>
        <button type="submit">Kayıt Ol</button>
      </form>
      <p>{message}</p>
    </div>
  );
}

export default Register;

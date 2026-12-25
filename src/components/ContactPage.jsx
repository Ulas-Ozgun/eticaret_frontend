import { useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../services/apiClient.js";
import { API_URL } from "../config/api.js";
import "./LegalPage.css";

function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await apiClient.post(`${API_URL}/contact`, form);
      setStatus(response.data.message || "Mesajınız alındı.");
      setForm({ name: "", email: "", message: "" });
    } catch (error) {
      setStatus(error.response?.data?.message || "Mesaj gönderilemedi.");
    }
  };

  return (
    <article className="legal-page">
      <h1>İletişim</h1>
      <p>
        Sipariş, iade ve kişisel veri talepleri için formu doldurun. Gönderdiğiniz ad,
        e-posta ve mesaj yalnızca yanıt için kullanılır. Ayrıntı için{" "}
        <Link to="/kvkk">KVKK</Link> metnine bakın.
      </p>
      <form className="contact-form" onSubmit={handleSubmit}>
        <input
          placeholder="Ad Soyad"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          type="email"
          placeholder="E-posta"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <textarea
          placeholder="Mesajınız"
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          required
          minLength={10}
        />
        <button type="submit">Gönder</button>
      </form>
      {status && <p>{status}</p>}
    </article>
  );
}

export default ContactPage;

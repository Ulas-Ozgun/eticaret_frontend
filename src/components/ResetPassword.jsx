import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../services/AuthService.js";
import "./Auth.css";

function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: params.get("email") || "",
    token: params.get("token") || "",
    newPassword: "",
  });
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await resetPassword(form.email, form.token, form.newPassword);
      setMessage(data.message);
      setTimeout(() => navigate("/login"), 800);
    } catch (error) {
      setMessage(error.response?.data?.message || "Sıfırlama başarısız.");
    }
  };

  return (
    <div className="auth-container">
      <h2>Şifre sıfırla</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="E-posta"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <input
          placeholder="Sıfırlama kodu"
          value={form.token}
          onChange={(e) => setForm({ ...form, token: e.target.value })}
          required
        />
        <input
          type="password"
          placeholder="Yeni şifre"
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          required
        />
        <button type="submit">Şifreyi kaydet</button>
      </form>
      <p>{message}</p>
    </div>
  );
}

export default ResetPassword;

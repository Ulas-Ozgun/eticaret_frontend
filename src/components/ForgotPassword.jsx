import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../services/AuthService.js";
import "./Auth.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [token, setToken] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await forgotPassword(email);
      setMessage(data.message);
      setToken(data.resetToken || "");
    } catch (error) {
      setMessage(error.response?.data?.message || "İstek başarısız.");
    }
  };

  return (
    <div className="auth-container">
      <h2>Şifremi unuttum</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="E-posta"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit">Sıfırlama bağlantısı gönder</button>
      </form>
      <p>{message}</p>
      {token && (
        <p>
          Yerel geliştirme bağlantısı hazır.{" "}
          <Link to={`/reset-password?email=${encodeURIComponent(email)}&token=${token}`}>
            Şifreyi sıfırla
          </Link>
        </p>
      )}
    </div>
  );
}

export default ForgotPassword;

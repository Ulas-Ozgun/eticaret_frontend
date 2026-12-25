import { useEffect, useState } from "react";
import { getMe, requestSeller } from "../services/AuthService.js";
import { isLoggedIn } from "../services/session.js";
import "./Auth.css";

function SellerApply() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) return;
    getMe()
      .then((data) => setPending(Boolean(data.sellerRequested)))
      .catch(() => setMessage("Başvuru durumu alınamadı."));
  }, []);

  if (!isLoggedIn()) {
    return <p style={{ padding: 30 }}>Satıcı başvurusu için giriş yapın.</p>;
  }

  const apply = async () => {
    try {
      const data = await requestSeller();
      setPending(true);
      setMessage(data.message);
    } catch (error) {
      setMessage(error.response?.data?.message || "Başvuru gönderilemedi.");
    }
  };

  return (
    <div className="auth-container">
      <h2>Satıcı başvurusu</h2>
      <p>Onaylandıktan sonra yeniden giriş yaparak satıcı paneline geçebilirsin.</p>
      <button type="button" onClick={apply} disabled={pending}>
        {pending ? "Başvuru bekleniyor" : "Başvur"}
      </button>
      <p>{message}</p>
    </div>
  );
}

export default SellerApply;

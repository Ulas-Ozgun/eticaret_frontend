import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div style={{ padding: "60px 24px", textAlign: "center" }}>
      <h1>404</h1>
      <p>Aradığın sayfa bulunamadı.</p>
      <Link to="/">Ana sayfaya dön</Link>
    </div>
  );
}

export default NotFoundPage;

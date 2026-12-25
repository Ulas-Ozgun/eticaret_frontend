import { Navigate } from "react-router-dom";
import { getRole, isLoggedIn } from "../services/session.js";

function RequireRole({ role, children }) {
  const currentRole = getRole();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  if (currentRole !== role) {
    return (
      <h2 style={{ padding: 50, color: "red" }}>Bu sayfaya erişimin yok</h2>
    );
  }

  return children;
}

export default RequireRole;

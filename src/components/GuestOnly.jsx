import { Navigate } from "react-router-dom";
import { isLoggedIn } from "../services/session.js";

function GuestOnly({ children }) {
  if (isLoggedIn()) return <Navigate to="/" replace />;
  return children;
}

export default GuestOnly;

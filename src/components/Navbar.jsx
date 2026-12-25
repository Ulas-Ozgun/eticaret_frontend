import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import apiClient from "../services/apiClient.js";
import { getCartCount } from "../services/CartService.js";
import { getFavoriteCount } from "../services/FavoriteService.js";
import { logoutUser } from "../services/AuthService.js";
import {
  clearSession,
  getRole,
  getUserName,
  isLoggedIn,
  SESSION_EVENT,
} from "../services/session.js";
import "./Navbar.css";

import { API_URL } from "../config/api.js";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [sessionTick, setSessionTick] = useState(0);
  const loggedIn = isLoggedIn();
  const userName = getUserName();
  const role = getRole();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [categories, setCategories] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [favCount, setFavCount] = useState(0);

  const getDisplayName = (categoryName) => {
    if (categoryName === "Elektronik") {
      return "Saat";
    }
    return categoryName;
  };

  useEffect(() => {
    const sync = () => setSessionTick((n) => n + 1);
    window.addEventListener(SESSION_EVENT, sync);
    return () => window.removeEventListener(SESSION_EVENT, sync);
  }, []);

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    apiClient.get(`${API_URL}/Category`).then((res) => {
      setCategories(res.data || []);
    });
  }, []);

  useEffect(() => {
    if (!loggedIn) {
      setCartCount(0);
      setFavCount(0);
      return;
    }
    getCartCount().then(setCartCount).catch(() => setCartCount(0));
    getFavoriteCount().then(setFavCount).catch(() => setFavCount(0));
  }, [loggedIn, sessionTick, location.pathname]);

  const handleLogout = async () => {
    await logoutUser();
    clearSession();
    navigate("/login");
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    const params = new URLSearchParams(location.search);
    if (value) params.set("q", value);
    else params.delete("q");
    navigate(`/?${params.toString()}`);
  };

  const goCategory = (catId) => {
    const params = new URLSearchParams();
    params.set("catId", String(catId));
    navigate(`/?${params.toString()}`);
    setDropdownOpen(false);
    setMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <h2 className="logo" onClick={() => navigate("/")}>
          ÖZGÜN <span>SHOP</span>
        </h2>

        <div className="category-menu">
          <button
            className="category-button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            Kategoriler ▾
          </button>

          {dropdownOpen && (
            <div className="category-dropdown">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="category-item"
                  onClick={() => goCategory(cat.id)}
                >
                  {getDisplayName(cat.name)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="navbar-center">
        <input
          type="text"
          placeholder="Ürün ara..."
          className="search-bar"
          value={query}
          onChange={handleSearchChange}
        />
        <button
          type="button"
          className="btn-visual-search"
          onClick={() => navigate("/visual-search")}
          title="Görsel ara"
        >
          🔍 Görsel ara
        </button>
      </div>

      <button
        type="button"
        className="navbar-toggle"
        onClick={() => setMenuOpen((open) => !open)}
      >
        Menü
      </button>

      <div className={`navbar-right ${menuOpen ? "open" : ""}`}>
        {loggedIn && (
          <>
            <span className="welcome">
              Hoş geldin, <b>{userName}</b>
            </span>

            <button onClick={() => navigate("/profile")} className="btn-profile">
              Profil
            </button>

            <button onClick={() => navigate("/cart")} className="btn-cart">
              🛒 Sepetim{cartCount > 0 ? ` (${cartCount})` : ""}
            </button>

            <button onClick={() => navigate("/orders")} className="btn-orders">
              📦 Siparişlerim
            </button>

            <button onClick={() => navigate("/favorites")} className="btn-fav">
              ❤️ Favorilerim{favCount > 0 ? ` (${favCount})` : ""}
            </button>

            {role === "User" && (
              <button onClick={() => navigate("/seller-apply")} className="btn-profile">
                Satıcı ol
              </button>
            )}

            {role?.toLowerCase() === "admin" && (
              <>
                <button
                  onClick={() => navigate("/admin-panel")}
                  className="btn-admin"
                >
                  ⚙️ Admin Paneli
                </button>

                <button
                  onClick={() => navigate("/admin-orders")}
                  className="btn-orders-control"
                >
                  📦 Siparişleri Yönet
                </button>
              </>
            )}

            {role?.toLowerCase() === "satıcı" && (
              <button
                onClick={() => navigate("/seller-panel")}
                className="btn-admin"
              >
                🏪 Satıcı Paneli
              </button>
            )}

            <button onClick={handleLogout} className="btn-logout">
              🚪 Çıkış Yap
            </button>
          </>
        )}

        {!loggedIn && (
          <>
            <button onClick={() => navigate("/login")} className="btn-login">
              🔐 Giriş Yap
            </button>
            <button
              onClick={() => navigate("/register")}
              className="btn-register"
            >
              📝 Kayıt Ol
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;

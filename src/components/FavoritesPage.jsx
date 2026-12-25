import React, { useEffect, useState } from "react";
import {
  getFavorites,
  removeFavorite as deleteFavorite,
} from "../services/FavoriteService.js";
import "./FavoritesPage.css";

import { assetUrl } from "../config/api.js";
import { getUserId, isLoggedIn } from "../services/session.js";

function FavoritesPage() {
  const [favorites, setFavorites] = useState([]);
  const userId = getUserId();
  const loggedIn = isLoggedIn();

  // 🔹 Sayfa yüklendiğinde favorileri getir
  useEffect(() => {
    const fetchFavorites = async () => {
      if (!loggedIn) return;
      try {
        const data = await getFavorites(userId);
        setFavorites(data);
      } catch (err) {
        console.error("Favoriler yüklenemedi:", err);
      }
    };

    fetchFavorites();
  }, [loggedIn, userId]);

  // 🔹 Favoriden kaldırma işlemi
  const removeFavorite = async (id) => {
    try {
      await deleteFavorite(id);
      setFavorites(favorites.filter((f) => f.id !== id));
    } catch (err) {
      console.error("Favori silinemedi:", err);
    }
  };

  if (!loggedIn) {
    return <p style={{ padding: "30px" }}>🔐 Lütfen giriş yapın.</p>;
  }

  return (
    <div className="favorites-container">
      <h1>❤️ Favorilerim</h1>

      {favorites.length === 0 ? (
        <p>Henüz favori ürününüz yok 😢</p>
      ) : (
        <div className="favorites-grid">
          {favorites.map((fav) => (
            <div key={fav.id} className="favorite-card">
              <img
                src={assetUrl(fav.product.imageUrl)}
                alt={fav.product.name}
                className="favorite-image"
              />
              <h3>{fav.product.name}</h3>
              <p>{fav.product.description}</p>
              <span className="favorite-price">{fav.product.price} ₺</span>
              <button
                className="remove-btn"
                onClick={() => removeFavorite(fav.id)}
              >
                ❌ Kaldır
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default FavoritesPage;

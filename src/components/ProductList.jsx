import React, { useCallback, useEffect, useState } from "react";
import apiClient from "../services/apiClient.js";
import { getFavoriteIds, toggleFavorite } from "../services/FavoriteService.js";
import { getDiscountedProducts } from "../services/ProductService.js";
import "./ProductList.css";
import { useNavigate, useLocation } from "react-router-dom";
import HomeSlider from "./HomeSlider";
import HeroStage from "./HeroStage";
import Pagination from "./Pagination";
import useHybridPagination from "../hooks/useHybridPagination";
import { API_URL, assetUrl } from "../config/api.js";
import { getUserId, isLoggedIn } from "../services/session.js";

function ProductList() {
  const location = useLocation();
  const navigate = useNavigate();

  const userId = getUserId();
  const loggedIn = isLoggedIn();
  const [recentViews, setRecentViews] = useState([]);
  const [discountedProducts, setDiscountedProducts] = useState([]);
  const [sortBy, setSortBy] = useState("newest");
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [loadError, setLoadError] = useState("");

  const params = new URLSearchParams(location.search);
  const catId = params.get("catId");
  const searchTerm = params.get("q") || "";

  const {
    products,
    block,
    totalBlocks,
    totalCount,
    hasMoreInBlock,
    loading,
    initialLoading,
    sentinelRef,
    goToBlock,
  } = useHybridPagination({
    categoryId: catId ? Number(catId) : null,
    search: searchTerm || null,
    sortBy,
    excludeDiscounted: true,
  });

  const loadRecentViews = useCallback(async () => {
    if (!loggedIn) return;
    try {
      const res = await apiClient.get(`${API_URL}/RecentViews/${userId}`);
      setRecentViews(res.data);
    } catch {
      setRecentViews([]);
    }
  }, [loggedIn, userId]);

  const loadDiscountedProducts = useCallback(async () => {
    try {
      const data = await getDiscountedProducts(20);
      setDiscountedProducts(data || []);
      setLoadError("");
    } catch {
      setDiscountedProducts([]);
      setLoadError("Kampanyalı ürünler yüklenemedi.");
    }
  }, []);

  const loadFavoriteIds = useCallback(async () => {
    if (!loggedIn) {
      setFavoriteIds([]);
      return;
    }
    try {
      const ids = await getFavoriteIds();
      setFavoriteIds(ids);
    } catch {
      setFavoriteIds([]);
    }
  }, [loggedIn]);

  useEffect(() => {
    loadRecentViews();
    loadDiscountedProducts();
    loadFavoriteIds();
  }, [loadRecentViews, loadDiscountedProducts, loadFavoriteIds]);

  const addToCart = (productId) => {
    if (!loggedIn) return alert("Lütfen giriş yapın!");
    navigate(`/product/${productId}`);
  };

  const addToFavorites = async (productId) => {
    if (!loggedIn) return alert("Favori için giriş yapmalısınız!");
    try {
      const data = await toggleFavorite(productId);
      setFavoriteIds((prev) =>
        data.favorited ? [...prev, productId] : prev.filter((id) => id !== productId)
      );
    } catch (error) {
      alert(error.response?.data?.message || "Favori güncellenemedi.");
    }
  };

  const tiltCard = (event) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty("--ry", `${x * 8}deg`);
    card.style.setProperty("--rx", `${y * -8}deg`);
  };

  const resetTilt = (event) => {
    event.currentTarget.style.setProperty("--rx", "0deg");
    event.currentTarget.style.setProperty("--ry", "0deg");
  };

  return (
    <>
      <HeroStage images={discountedProducts.map((item) => assetUrl(item.imageUrl))} />

      <aside className="demo-banner" role="note">
        <strong>Demo mağaza.</strong> Gerçek satış yok, ödeme alınmaz, sipariş teslim edilmez.
        Gerçek telefon ve adres yazmayın.
      </aside>

      {loadError && <p className="empty-text">{loadError}</p>}

      <div className="product-list-container">
        <div className="list-toolbar">
          {totalCount > 0 && (
            <div className="product-count-info">
              Toplam <strong>{totalCount}</strong> ürün bulundu
              {totalBlocks > 1 && (
                <span>
                  {" "}
                  — Sayfa <strong>{block}</strong> / {totalBlocks}
                </span>
              )}
            </div>
          )}
          <div className="sort-wrapper">
            <label className="sort-label">Sırala:</label>
            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">En Yeniler</option>
              <option value="price_asc">Fiyat: Düşükten Yükseğe</option>
              <option value="price_desc">Fiyat: Yüksekten Düşüğe</option>
              <option value="most_reviewed">En Çok Yorum Alan</option>
              <option value="top_rated">En Yüksek Puan</option>
            </select>
          </div>
        </div>

        {initialLoading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
            <p>Ürünler yükleniyor...</p>
          </div>
        ) : products.length === 0 ? (
          <p className="empty-text">Ürün bulunamadı</p>
        ) : (
          <>
            <div className="product-grid">
              {products.map((product) => {
                const favorited = favoriteIds.includes(product.id);
                return (
                  <div
                    key={product.id}
                    className="product-card"
                    onMouseMove={tiltCard}
                    onMouseLeave={resetTilt}
                  >
                    {product.oldPrice && product.oldPrice > product.price && (
                      <div className="product-discount-tag">
                        %{Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}
                      </div>
                    )}

                    <button
                      className={`fav-icon ${favorited ? "active" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        addToFavorites(product.id);
                      }}
                    >
                      {favorited ? "💖" : "🤍"}
                    </button>

                    <div
                      className="product-img-wrapper"
                      onClick={() => navigate(`/product/${product.id}`)}
                    >
                      <img
                        src={assetUrl(product.imageUrl)}
                        alt={product.name}
                        className="product-image"
                        loading="lazy"
                      />
                    </div>

                    <div className="product-info">
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>

                      <div className="product-bottom">
                        <div className="price-area">
                          {product.oldPrice && product.oldPrice > product.price && (
                            <span className="old-price">{product.oldPrice} ₺</span>
                          )}
                          <span className="price">{product.price} ₺</span>
                        </div>

                        <button
                          className="add-btn"
                          onClick={() => addToCart(product.id)}
                          disabled={product.stock <= 0}
                        >
                          Sepete Ekle
                        </button>
                      </div>

                      <div className="stock-status">
                        {product.stock > 0 ? (
                          <span className="in-stock">
                            {product.stock} adet var
                          </span>
                        ) : (
                          <span className="out-stock">Tükendi</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMoreInBlock && (
              <div ref={sentinelRef} className="scroll-sentinel">
                {loading && (
                  <div className="loading-more">
                    <div className="loading-spinner small" />
                    <span>Daha fazla ürün yükleniyor...</span>
                  </div>
                )}
              </div>
            )}

            {!hasMoreInBlock && totalBlocks > 1 && (
              <Pagination
                currentBlock={block}
                totalBlocks={totalBlocks}
                onBlockChange={goToBlock}
              />
            )}
          </>
        )}
      </div>

      <HomeSlider />

      {recentViews.length > 0 && (
        <>
          <h2 className="recent-title">Son Görüntülenenler</h2>
          <div className="recent-slider">
            {recentViews.map((rv) => (
              <div
                key={rv.id}
                className="recent-item"
                onClick={() => navigate(`/product/${rv.productId}`)}
              >
                <img src={assetUrl(rv.imageUrl)} alt={rv.productName} />
                <div className="recent-title">{rv.productName}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {discountedProducts.length > 0 && (
        <div className="discount-section">
          <h2 className="discount-section-title">Kampanyalı Ürünler</h2>
          <div className="discount-slider">
            {discountedProducts.map((dp) => (
              <div
                key={dp.id}
                className="discount-card"
                onClick={() => navigate(`/product/${dp.id}`)}
              >
                <div className="discount-badge">%{dp.discountPercent}</div>
                <div className="discount-img-wrapper">
                  <img
                    src={assetUrl(dp.imageUrl)}
                    alt={dp.name}
                    loading="lazy"
                  />
                </div>
                <div className="discount-info">
                  <span className="discount-name">{dp.name}</span>
                  <div className="discount-prices">
                    <span className="discount-old-price">{dp.oldPrice} ₺</span>
                    <span className="discount-new-price">{dp.price} ₺</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default ProductList;

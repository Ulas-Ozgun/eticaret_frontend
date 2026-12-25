import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiClient from "../services/apiClient.js";
import { addToCart as addCartItem } from "../services/CartService.js";
import { getFavoriteIds, toggleFavorite } from "../services/FavoriteService.js";
import { getUserId, isLoggedIn } from "../services/session.js";
import { API_URL, assetUrl } from "../config/api.js";
import "./ProductDetail.css";

function creditParts(text) {
  const raw = typeof text === "string" ? text.trim() : "";
  const match = raw.match(/^(.*?)\s*\((https?:\/\/[^)]+)\)\s*$/);
  if (!match) return { label: raw, href: "" };
  return { label: match[1].trim(), href: match[2] };
}

function pickAiSummary(data) {
  if (!data || typeof data !== "object") return "";
  const raw = data.aiSummary ?? data.AiSummary;
  return typeof raw === "string" ? raw.trim() : "";
}

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const userId = getUserId();

  const [product, setProduct] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [favorited, setFavorited] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");

  const [bedenler, setBedenler] = useState([]);
  const [numaralar, setNumaralar] = useState([]);

  const [reviews, setReviews] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [rating, setRating] = useState(0);
  const [averageRating, setAverageRating] = useState(0);

  const [relatedProducts, setRelatedProducts] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setAiLoading(false);
  }, [id]);

  // 🔥 1) Son bakılan ürün tablosuna kayıt
  useEffect(() => {
    if (!userId || !id) return;

    const saveRecentView = async () => {
      try {
        await apiClient.post(`${API_URL}/RecentViews`, {
          userId: Number(userId),
          productId: Number(id),
        });

        // İstersen ana sayfadaki slider hemen güncellensin diye:
        // (ProductList'te window.addEventListener("recent-updated", ...) ile dinleyebilirsin)
        window.dispatchEvent(new Event("recent-updated"));
      } catch (err) {
        console.error("RecentViews kaydedilemedi:", err.response || err);
      }
    };

    saveRecentView();
  }, [id, userId]);

  // 🔹 2) Ürün detayını yükle
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await apiClient.get(`${API_URL}/Product/${id}`);
        setProduct(res.data);
        setLoadError("");
      } catch (err) {
        setProduct(null);
        setLoadError(err.response?.status === 404 ? "Ürün bulunamadı." : "Ürün getirilemedi.");
      }
    };

    if (id) fetchProduct();
  }, [id]);

  useEffect(() => {
    if (!isLoggedIn() || !id) {
      setFavorited(false);
      return;
    }
    getFavoriteIds()
      .then((ids) => setFavorited(ids.includes(Number(id))))
      .catch(() => setFavorited(false));
  }, [id]);

  // 🔹 Önerilen ürünleri getir (aynı kategori)
  useEffect(() => {
    if (!id) return;
    const fetchRelated = async () => {
      try {
        const res = await apiClient.get(`${API_URL}/Product/${id}/related?limit=10`);
        setRelatedProducts(res.data || []);
      } catch {
        setRelatedProducts([]);
      }
    };
    fetchRelated();
  }, [id]);

  // 🔹 3) Ürüne ait yorumları getir
  const fetchReviews = async () => {
    try {
      const res = await apiClient.get(`${API_URL}/Review/${id}`);
      const sorted = res.data.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setReviews(sorted);

      if (sorted.length > 0) {
        const total = sorted.reduce((sum, r) => sum + r.rating, 0);
        setAverageRating((total / sorted.length).toFixed(1));
      } else {
        setAverageRating(0);
      }
    } catch (err) {
      console.error("Yorumlar alınamadı:", err);
    }
  };

  useEffect(() => {
    if (id) fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Gemini özet arka planda yazılınca yakala (mobil ile aynı mantık)
  useEffect(() => {
    if (!id) return;

    const hasReviews = reviews.length > 0;
    const aiText = product?.aiSummary;
    const aiAvailable = !!(aiText && String(aiText).trim().length > 0);

    if (!hasReviews || aiAvailable) return;

    let cancelled = false;
    setAiLoading(true);

    const fetchFreshProduct = async () => {
      const res = await apiClient.get(`${API_URL}/Product/${id}`, {
        params: { _t: Date.now() },
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
      });
      return res.data;
    };

    (async () => {
      try {
        const maxAttempts = 120;
        for (let attempt = 0; !cancelled && attempt < maxAttempts; attempt++) {
          if (attempt > 0) await new Promise((r) => setTimeout(r, 2000));
          try {
            const next = await fetchFreshProduct();
            if (cancelled) break;
            const text = pickAiSummary(next);
            if (text.length > 0) {
              setProduct((prev) => {
                if (!prev) return next;
                return {
                  ...prev,
                  aiSummary: text,
                  aiSummaryUpdatedAt:
                    next.aiSummaryUpdatedAt ?? next.AiSummaryUpdatedAt ?? null,
                };
              });
              return;
            }
          } catch {
            /* yeniden dene */
          }
        }
      } finally {
        if (!cancelled) setAiLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      setAiLoading(false);
    };
  }, [id, reviews.length, product?.aiSummary]);

  // Sekmeye dönünce tek istek (özet oluşmuş olabilir)
  useEffect(() => {
    if (!id || reviews.length === 0) return;
    const hasAi =
      product?.aiSummary && String(product.aiSummary).trim().length > 0;
    if (hasAi) return;

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      apiClient
        .get(`${API_URL}/Product/${id}`, {
          params: { _t: Date.now() },
          headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
        })
        .then((res) => {
          const text = pickAiSummary(res.data);
          if (text.length > 0) {
            setProduct((prev) => {
              if (!prev) return res.data;
              return {
                ...prev,
                aiSummary: text,
                aiSummaryUpdatedAt:
                  res.data.aiSummaryUpdatedAt ??
                  res.data.AiSummaryUpdatedAt ??
                  null,
              };
            });
            setAiLoading(false);
          }
        })
        .catch(() => {});
    };

    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [id, reviews.length, product?.aiSummary]);

  // 🔹 4) Beden / numara seçeneklerini getir
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        if (product?.category?.name === "Giyim") {
          const res = await apiClient.get(`${API_URL}/Beden/byProduct/${id}`);
          setBedenler(res.data);
        } else {
          setBedenler([]);
        }

        if (product?.category?.name === "Ayakkabı") {
          const res = await apiClient.get(`${API_URL}/Numara/byProduct/${id}`);
          setNumaralar(res.data);
        } else {
          setNumaralar([]);
        }
      } catch (err) {
        console.error("Beden/numara verisi alınamadı:", err);
      }
    };

    if (product && id) fetchOptions();
  }, [product, id]);

  // 🔹 5) Sepete ekle
  const addToCart = async () => {
    if (!isLoggedIn()) {
      alert("🔐 Lütfen giriş yap!");
      return;
    }

    const needsSize =
      (product.category?.name === "Giyim" && bedenler.length > 0) ||
      (product.category?.name === "Ayakkabı" && numaralar.length > 0);

    if (!selectedSize && needsSize) {
      alert("👕 veya 👟 için lütfen beden/numara seçin!");
      return;
    }

    try {
      await addCartItem(product.id, quantity, selectedSize);
      alert("Ürün sepete eklendi!");
    } catch (err) {
      alert(err.response?.data?.message || "Sepete eklenirken hata oluştu!");
    }
  };

  // 🔹 6) Favorilere ekle
  const addToFavorites = async () => {
    if (!isLoggedIn()) {
      alert("🔐 Favorilere eklemek için giriş yap!");
      return;
    }

    try {
      const data = await toggleFavorite(product.id);
      setFavorited(Boolean(data.favorited));
    } catch (err) {
      alert(err.response?.data?.message || "Favori güncellenirken hata oluştu!");
    }
  };

  // 🔹 7) Yorum gönder
  const submitReview = async (e) => {
    e.preventDefault();

    if (!isLoggedIn()) {
      alert("Yorum yapmak için giriş yapmalısın!");
      return;
    }
    if (!newComment || rating === 0) {
      alert("Yorum ve puan girmek zorunludur!");
      return;
    }

    try {
      await apiClient.post(`${API_URL}/Review`, {
        productId: parseInt(id),
        userId: parseInt(userId),
        comment: newComment,
        rating: parseInt(rating),
      });
      alert("Yorum eklendi!");
      setNewComment("");
      setRating(0);
      fetchReviews();
    } catch (err) {
      alert(err.response?.data?.message || "Yorum eklenirken hata oluştu!");
    }
  };

  // 🔹 8) Yorum sil
  const deleteReview = async (reviewId) => {
    const confirmDelete = window.confirm(
      "Yorumu silmek istediğine emin misin?"
    );
    if (!confirmDelete) return;

    try {
      await apiClient.delete(`${API_URL}/Review/${reviewId}?userId=${userId}`);
      alert("🗑️ Yorum silindi!");
      fetchReviews();
    } catch (err) {
      console.error("Silme hatası:", err);
      alert("🚫 Yorum silinirken hata oluştu!");
    }
  };

  if (loadError) {
    return (
      <p style={{ padding: "50px" }}>
        {loadError}{" "}
        <button type="button" onClick={() => navigate("/")}>
          Ana sayfa
        </button>
      </p>
    );
  }

  if (!product) {
    return <p className="detail-loading">Yükleniyor...</p>;
  }

  const tiltStage = (event) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = event.currentTarget;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty("--ry", `${x * 10}deg`);
    stage.style.setProperty("--rx", `${y * -8}deg`);
  };

  const resetStage = (event) => {
    event.currentTarget.style.setProperty("--rx", "0deg");
    event.currentTarget.style.setProperty("--ry", "0deg");
  };

  const sizeOptions =
    product.category?.name === "Giyim"
      ? bedenler.map((item) => ({ id: item.id, label: item.bedenAdi }))
      : product.category?.name === "Ayakkabı"
        ? numaralar.map((item) => ({ id: item.id, label: String(item.numaraDegeri) }))
        : [];

  return (
    <div className="detail-page">
      <button type="button" className="detail-back" onClick={() => navigate("/")}>
        Koleksiyona dön
      </button>

      <div className="detail-top">
        <div
          className="detail-left"
          onMouseMove={tiltStage}
          onMouseLeave={resetStage}
        >
          <div className="detail-stage">
            <img
              src={
                !product.imageUrl
                  ? "https://via.placeholder.com/150"
                  : assetUrl(product.imageUrl)
              }
              alt={product.name}
              className={`detail-image ${
                product.stock <= 0 ? "out-of-stock" : ""
              }`}
            />
          </div>
        </div>

        <div className="detail-right">
          <p className="detail-kicker">
            {product.category?.name || "Koleksiyon"}
            {product.subCategory?.name ? ` · ${product.subCategory.name}` : ""}
          </p>
          <h1 className="detail-name">{product.name}</h1>

          {averageRating > 0 ? (
            <div className="average-rating">
              <span className="avg-stars">{"★".repeat(Math.round(averageRating))}</span>
              <span className="avg-value">
                {averageRating} / 5 · {reviews.length} yorum
              </span>
            </div>
          ) : (
            <p className="no-rating">Henüz puan verilmemiş</p>
          )}

          <p className="detail-description">{product.description}</p>
          {product.imageCredit && (
            <p className="detail-credit">
              {creditParts(product.imageCredit).label}
              {creditParts(product.imageCredit).href ? (
                <>
                  {" "}
                  <a
                    href={creditParts(product.imageCredit).href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Kaynak
                  </a>
                </>
              ) : null}
            </p>
          )}

          <div className="detail-meta">
            <span className={product.stock > 0 ? "in-stock" : "out-stock"}>
              {product.stock > 0 ? `Stokta · ${product.stock} adet` : "Tükendi"}
            </span>
          </div>

          {sizeOptions.length > 0 && (
            <div className="option-group">
              <label>{product.category?.name === "Ayakkabı" ? "Numara" : "Beden"}</label>
              <div className="size-chips">
                {sizeOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={selectedSize === option.label ? "active" : ""}
                    onClick={() => setSelectedSize(option.label)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="detail-price-row">
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="detail-old-price">{product.oldPrice} ₺</span>
            )}
            <div className="detail-price">{product.price} ₺</div>
          </div>

          <div className="detail-buy-row">
            <div className="detail-quantity">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="qty-btn"
                type="button"
              >
                −
              </button>
              <span className="qty-value">{quantity}</span>
              <button
                onClick={() => setQuantity(Math.min(product.stock || 1, quantity + 1))}
                className="qty-btn"
                type="button"
              >
                +
              </button>
            </div>

            <div className="detail-buttons">
              <button
                className="btn-add-cart"
                onClick={addToCart}
                disabled={product.stock <= 0}
              >
                Sepete ekle
              </button>
              <button className="btn-add-fav" onClick={addToFavorites} type="button">
                {favorited ? "Favoriden çıkar" : "Favorilere ekle"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <div className="related-section">
          <h3>Önerilen ürünler</h3>
          <div className="related-slider">
            {relatedProducts.map((rp) => (
              <div
                key={rp.id}
                className="related-card"
                onClick={() => navigate(`/product/${rp.id}`)}
              >
                <div className="related-img-wrapper">
                  <img
                    src={assetUrl(rp.imageUrl)}
                    alt={rp.name}
                    loading="lazy"
                  />
                </div>
                <div className="related-info">
                  <span className="related-name">{rp.name}</span>
                  <span className="related-price">{rp.price} ₺</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Yapay zeka yorum özeti — yorumların hemen üstü */}
      {reviews.length > 0 &&
        (aiLoading ||
          (product.aiSummary &&
            String(product.aiSummary).trim().length > 0)) && (
          <div className="ai-summary-card" aria-live="polite">
            <div className="ai-summary-inner">
              <div className="ai-summary-header">
                <h3 className="ai-summary-title">Yapay zeka analizi</h3>
              </div>
              {aiLoading ? (
                <div className="ai-summary-loading">
                  <span className="ai-summary-spinner" aria-hidden />
                  <p>Yapay zeka yorumları analiz ediyor...</p>
                </div>
              ) : (
                <p className="ai-summary-text">{product.aiSummary}</p>
              )}
            </div>
          </div>
        )}

      {/* 🔹 ALTTA YORUM BÖLÜMÜ */}
      <div className="reviews-section">
        <h3>Yorumlar</h3>

        <div className="add-review">
          <textarea
            placeholder="Yorumunuzu yazın..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <div className="review-controls">
            <select value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="0">Puan seçin</option>
              {[1, 2, 3, 4, 5].map((r) => (
                <option key={r} value={r}>
                  {r} / 5
                </option>
              ))}
            </select>
            <button onClick={submitReview}>Gönder</button>
          </div>
        </div>

        <div className="review-list">
          {reviews.length === 0 ? (
            <p>Henüz yorum yok.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="review-item">
                <div className="review-header">
                  <strong>
                    {r.userName ? r.userName : `Kullanıcı #${r.userId || "?"}`}
                  </strong>
                  <span className="stars">{"★".repeat(r.rating)}</span>

                  {parseInt(userId) === r.userId && (
                    <button
                      className="delete-btn"
                      onClick={() => deleteReview(r.id)}
                    >
                      Sil
                    </button>
                  )}
                </div>
                <p>{r.comment}</p>
                <small>{new Date(r.createdAt).toLocaleString("tr-TR")}</small>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;

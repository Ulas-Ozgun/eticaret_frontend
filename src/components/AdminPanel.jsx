import React, { useEffect, useState } from "react";
import apiClient from "../services/apiClient.js";
import "./AdminPanel.css";
import Pagination from "./Pagination";
import ProductForm from "./ProductForm";
import useHybridPagination from "../hooks/useHybridPagination";

import { API_URL, assetUrl } from "../config/api.js";
import {
  approveSeller,
  getSellerRequests,
  rejectSeller,
} from "../services/AuthService.js";
import { getAllReviews } from "../services/OrderService.js";

function AdminPanel() {
  const [pendingProducts, setPendingProducts] = useState([]);
  const [sellerRequests, setSellerRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [orders, setOrders] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    price: "",
    categoryId: "",
    stock: 0,
    status: "Aktif",
  });

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [filteredSubs, setFilteredSubs] = useState([]);

  const [selectedSubCategory, setSelectedSubCategory] = useState("");

  const [bedenler, setBedenler] = useState([]);
  const [numaralar, setNumaralar] = useState([]);
  const [selectedBedenler, setSelectedBedenler] = useState([]);
  const [selectedNumaralar, setSelectedNumaralar] = useState([]);

  const [productSearch, setProductSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const role = localStorage.getItem("role");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(productSearch), 400);
    return () => clearTimeout(timer);
  }, [productSearch]);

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
    refresh: refreshProducts,
  } = useHybridPagination({
    includePending: true,
    search: debouncedSearch || null,
  });

  useEffect(() => {
    if (role === "Admin") {
      loadPendingProducts();
      loadOrders();
      loadOptions();
      loadSellerRequests();
      loadReviews();
      loadContactMessages();
    }
  }, [role]);

  useEffect(() => {
    apiClient.get(`${API_URL}/Category`).then((res) => setCategories(res.data));
    apiClient
      .get(`${API_URL}/SubCategory`)
      .then((res) => setSubCategories(res.data));
  }, []);

  const loadSellerRequests = async () => {
    try {
      setSellerRequests(await getSellerRequests());
    } catch {
      setSellerRequests([]);
    }
  };

  const loadReviews = async () => {
    try {
      setReviews(await getAllReviews());
    } catch {
      setReviews([]);
    }
  };

  const loadPendingProducts = async () => {
    try {
      const res = await apiClient.get(`${API_URL}/Product/pending`);
      setPendingProducts(res.data || []);
    } catch (error) {
      console.error("Bekleyen ürünler yüklenemedi:", error);
      setPendingProducts([]);
    }
  };

  const loadContactMessages = async () => {
    try {
      const res = await apiClient.get(`${API_URL}/contact`);
      setContactMessages(res.data || []);
    } catch {
      setContactMessages([]);
    }
  };

  const loadOrders = async () => {
    const res = await apiClient.get(`${API_URL}/Order/all`, {
      params: { userId: localStorage.getItem("userId") },
    });
    setOrders(res.data);
  };

  const loadOptions = async () => {
    const [bedenRes, numaraRes] = await Promise.all([
      apiClient.get(`${API_URL}/Beden`),
      apiClient.get(`${API_URL}/Numara`),
    ]);
    setBedenler(bedenRes.data);
    setNumaralar(numaraRes.data);
  };

  const handleCategoryChange = (e) => {
    const value = e.target.value;
    setNewProduct({ ...newProduct, categoryId: value });
    const subs = subCategories.filter((sc) => sc.categoryId === Number(value));
    setFilteredSubs(subs);
    setSelectedSubCategory("");
    setSelectedBedenler([]);
    setSelectedNumaralar([]);
  };

  const selectedCategoryName =
    categories.find((cat) => cat.id === Number(newProduct.categoryId))?.name || "";
  const showBedenler = selectedCategoryName.toLowerCase().includes("giyim");
  const showNumaralar = selectedCategoryName.toLowerCase().includes("ayakkabı");

  const handleAddOrUpdate = async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("Name", newProduct.name);
    formData.append("Description", newProduct.description);
    formData.append("Price", newProduct.price);
    formData.append("Stock", newProduct.stock);
    formData.append("CategoryId", newProduct.categoryId);
    formData.append("SubCategoryId", selectedSubCategory);

    if (imageFile) {
      formData.append("ImageFile", imageFile);
    }

    selectedBedenler.forEach((id) => formData.append("BedenIds", id));
    selectedNumaralar.forEach((id) => formData.append("NumaraIds", id));

    if (editingId) {
      await apiClient.put(`${API_URL}/Product/${editingId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("✏️ Ürün güncellendi");
      setEditingId(null);
    } else {
      await apiClient.post(`${API_URL}/Product/add-with-image`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("✅ Ürün eklendi");
    }

    resetForm();
    refreshProducts();
  };

  const handleEdit = (product) => {
    setEditingId(product.id);

    setNewProduct({
      name: product.name,
      description: product.description,
      price: product.price,
      categoryId: product.categoryId,
      stock: product.stock,
      status: product.status,
    });

    setPreviewUrl(assetUrl(product.imageUrl));

    const subs = subCategories.filter(
      (sc) => sc.categoryId === product.categoryId
    );
    setFilteredSubs(subs);
    setSelectedSubCategory(product.subCategoryId || "");

    Promise.all([
      apiClient.get(`${API_URL}/Beden/byProduct/${product.id}`),
      apiClient.get(`${API_URL}/Numara/byProduct/${product.id}`),
    ]).then(([bedenRes, numaraRes]) => {
      setSelectedBedenler((bedenRes.data || []).map((item) => item.id));
      setSelectedNumaralar((numaraRes.data || []).map((item) => item.id));
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setNewProduct({
      name: "",
      description: "",
      price: "",
      categoryId: "",
      stock: 0,
      status: "Aktif",
    });
    setImageFile(null);
    setPreviewUrl(null);
    setSelectedBedenler([]);
    setSelectedNumaralar([]);
    setSelectedSubCategory("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Silmek istediğine emin misin?")) return;
    await apiClient.delete(`${API_URL}/Product/${id}`);
    refreshProducts();
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImageFile(file);
    if (file) setPreviewUrl(URL.createObjectURL(file));
  };

  if (role !== "Admin") {
    return (
      <h2 style={{ padding: 50, color: "red" }}>🚫 Bu sayfaya erişimin yok</h2>
    );
  }

  return (
    <div className="admin-panel">
      <h1>🛠️ Admin Paneli</h1>

      <h2>Satıcı başvuruları</h2>
      {sellerRequests.length === 0 ? (
        <p>Bekleyen satıcı başvurusu yok.</p>
      ) : (
        <ul>
          {sellerRequests.map((item) => (
            <li key={item.id}>
              {item.name} ({item.email}){" "}
              <button
                type="button"
                onClick={async () => {
                  await approveSeller(item.id);
                  loadSellerRequests();
                }}
              >
                Onayla
              </button>
              <button
                type="button"
                onClick={async () => {
                  await rejectSeller(item.id);
                  loadSellerRequests();
                }}
              >
                Reddet
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2>Yorum moderasyonu</h2>
      {reviews.length === 0 ? (
        <p>Yorum yok.</p>
      ) : (
        <ul>
          {reviews.slice(0, 20).map((review) => (
            <li key={review.id}>
              {review.productName}: {review.comment} ({review.rating}){" "}
              <button
                type="button"
                onClick={async () => {
                  await apiClient.delete(`${API_URL}/Review/${review.id}`);
                  loadReviews();
                }}
              >
                Sil
              </button>
            </li>
          ))}
        </ul>
      )}

      <ProductForm
        editingId={editingId}
        newProduct={newProduct}
        setNewProduct={setNewProduct}
        categories={categories}
        filteredSubs={filteredSubs}
        selectedSubCategory={selectedSubCategory}
        setSelectedSubCategory={setSelectedSubCategory}
        handleCategoryChange={handleCategoryChange}
        previewUrl={previewUrl}
        handleImageChange={handleImageChange}
        imageFile={imageFile}
        bedenler={bedenler}
        numaralar={numaralar}
        selectedBedenler={selectedBedenler}
        setSelectedBedenler={setSelectedBedenler}
        selectedNumaralar={selectedNumaralar}
        setSelectedNumaralar={setSelectedNumaralar}
        showBedenler={showBedenler}
        showNumaralar={showNumaralar}
        onSubmit={handleAddOrUpdate}
        onReset={resetForm}
      />

      {/* Bekleyen Ürünler */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
        <h2>⏳ Onay Bekleyen Ürünler {pendingProducts.length > 0 && `(${pendingProducts.length})`}</h2>
        <button
          onClick={async () => {
            if (window.confirm("Tüm bekleyen ürünleri onaylamak istediğinize emin misiniz?")) {
              try {
                const res = await apiClient.post(`${API_URL}/Product/approve-all`);
                alert(res.data.message || "✅ Tüm ürünler onaylandı!");
                loadPendingProducts();
                refreshProducts();
              } catch (error) {
                alert("❌ Hata: " + (error.response?.data?.message || error.message));
              }
            }
          }}
          style={{
            background: "#28a745",
            color: "white",
            border: "none",
            borderRadius: "6px",
            padding: "8px 16px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600",
          }}
        >
          ✅ Tümünü Onayla
        </button>
      </div>
      {pendingProducts.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Ürün Adı</th>
              <th>Satıcı</th>
              <th>Fiyat</th>
              <th>Kategori</th>
              <th>Görsel</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {pendingProducts.map((p) => (
              <tr key={p.id} style={{ backgroundColor: "#fff9e6" }}>
                <td>{p.id}</td>
                <td>{p.name}</td>
                <td>
                  <strong>{p.sellerName || "Bilinmiyor"}</strong>
                </td>
                <td>{p.price} ₺</td>
                <td>{p.categoryName}</td>
                <td>
                  {p.imageUrl && (
                    <img src={assetUrl(p.imageUrl)} width="60" height="60" />
                  )}
                </td>
                <td>
                  <button
                    onClick={async () => {
                      if (window.confirm(`"${p.name}" ürününü onaylamak istediğinize emin misiniz?`)) {
                        try {
                          await apiClient.post(`${API_URL}/Product/${p.id}/approve`);
                          alert(`✅ "${p.name}" onaylandı ve yayınlandı!`);
                          loadPendingProducts();
                          refreshProducts();
                        } catch (error) {
                          alert("❌ Onaylama başarısız: " + (error.response?.data?.message || error.message));
                        }
                      }
                    }}
                    style={{
                      background: "#28a745",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px 12px",
                      cursor: "pointer",
                      marginRight: "4px",
                    }}
                  >
                    ✅ Onayla
                  </button>
                  <button
                    onClick={async () => {
                      const reason = window.prompt(`"${p.name}" ürününü reddetme sebebi (opsiyonel):`);
                      if (reason !== null) {
                        try {
                          const reasonParam = reason ? `?reason=${encodeURIComponent(reason)}` : '';
                          await apiClient.post(`${API_URL}/Product/${p.id}/reject${reasonParam}`);
                          alert(`❌ "${p.name}" reddedildi ve silindi.`);
                          loadPendingProducts();
                          refreshProducts();
                        } catch (error) {
                          alert("❌ Reddetme başarısız: " + (error.response?.data?.message || error.message));
                        }
                      }
                    }}
                    style={{
                      background: "#dc3545",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px 12px",
                      cursor: "pointer",
                    }}
                  >
                    ❌ Reddet
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p style={{ padding: "20px", color: "#666", fontStyle: "italic" }}>
          Şu anda onay bekleyen ürün yok.
        </p>
      )}

      {/* Ürün Listesi — Hybrid Pagination */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "30px", flexWrap: "wrap", gap: "12px" }}>
        <h2 style={{ margin: 0 }}>📦 Tüm Ürünler</h2>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div className="panel-search-wrapper">
            <span className="panel-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Ürün ara..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="panel-search-input"
            />
            {productSearch && (
              <button
                className="panel-search-clear"
                onClick={() => setProductSearch("")}
              >
                ✕
              </button>
            )}
          </div>
          {totalCount > 0 && (
            <span style={{ color: "#666", fontSize: "14px", whiteSpace: "nowrap" }}>
              <strong style={{ color: "#ff6600" }}>{totalCount}</strong> ürün
              {totalBlocks > 1 && <> — Sayfa <strong>{block}</strong> / {totalBlocks}</>}
            </span>
          )}
        </div>
      </div>

      {initialLoading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>Ürünler yükleniyor...</p>
        </div>
      ) : products.length === 0 ? (
        <p style={{ padding: "20px", color: "#888" }}>Henüz ürün yok.</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Ad</th>
                <th>Fiyat</th>
                <th>Stok</th>
                <th>Durum</th>
                <th>Kategori</th>
                <th>Alt Kategori</th>
                <th>Görsel</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.name}</td>
                  <td>{p.price} ₺</td>
                  <td>{p.stock}</td>
                  <td>{p.status}</td>
                  <td>{p.categoryName || "-"}</td>
                  <td>{p.subCategoryName || "-"}</td>
                  <td>
                    {p.imageUrl && (
                      <img src={assetUrl(p.imageUrl)} width="60" height="60" />
                    )}
                  </td>
                  <td>
                    <button onClick={() => handleEdit(p)} className="btn-edit">
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="btn-delete"
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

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

      <h2>İletişim mesajları {contactMessages.length > 0 && `(${contactMessages.length})`}</h2>
      {contactMessages.length === 0 ? (
        <p>Henüz iletişim mesajı yok.</p>
      ) : (
        <div className="contact-admin-list">
          {contactMessages.map((item) => (
            <article key={item.id} className="contact-admin-item">
              <header>
                <strong>{item.name}</strong>
                <a href={`mailto:${item.email}`}>{item.email}</a>
                <span>{new Date(item.createdAt).toLocaleString("tr-TR")}</span>
              </header>
              <p>{item.message}</p>
            </article>
          ))}
        </div>
      )}

      {/* Siparişler */}
      <h2>📜 Siparişler</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Kullanıcı</th>
            <th>Ürün</th>
            <th>Adet</th>
            <th>Fiyat</th>
            <th>Tarih</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{o.userName}</td>
              <td>{o.productName}</td>
              <td>{o.quantity}</td>
              <td>{o.totalPrice} ₺</td>
              <td>{new Date(o.orderDate).toLocaleString("tr-TR")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminPanel;

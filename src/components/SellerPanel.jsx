import React, { useEffect, useState } from "react";
import apiClient from "../services/apiClient.js";
import "./AdminPanel.css";
import Pagination from "./Pagination";
import ProductForm from "./ProductForm";
import useHybridPagination from "../hooks/useHybridPagination";

import { API_URL, assetUrl } from "../config/api.js";

function SellerPanel() {
  const [orders, setOrders] = useState([]);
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

  const userId = localStorage.getItem("userId");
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
    sellerId: userId ? Number(userId) : null,
    search: debouncedSearch || null,
  });

  useEffect(() => {
    if (role === "Satıcı" && userId) {
      loadOrders();
      loadOptions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, userId]);

  useEffect(() => {
    apiClient.get(`${API_URL}/Category`).then((res) => setCategories(res.data));
    apiClient
      .get(`${API_URL}/SubCategory`)
      .then((res) => setSubCategories(res.data));
  }, []);

  const loadOrders = async () => {
    if (!userId) return;
    try {
      const res = await apiClient.get(`${API_URL}/Order/all`, {
        params: { sellerId: userId, userId },
      });
      setOrders(res.data);
    } catch (error) {
      console.error("Siparişler yüklenemedi:", error);
    }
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

  const selectedCategoryName = categories.find(cat => cat.id === Number(newProduct.categoryId))?.name || "";
  const showBedenler = selectedCategoryName.toLowerCase().includes("giyim");
  const showNumaralar = selectedCategoryName.toLowerCase().includes("ayakkabı");

  const handleAddOrUpdate = async (e) => {
    e.preventDefault();

    if (!userId) {
      alert("Kullanıcı bilgisi bulunamadı!");
      return;
    }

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

    try {
      if (editingId) {
        await apiClient.put(`${API_URL}/Product/${editingId}?userId=${userId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        alert("✏️ Ürün güncellendi");
        setEditingId(null);
      } else {
        await apiClient.post(`${API_URL}/Product/add-with-image?userId=${userId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        if (role === "Satıcı") {
          alert("✅ Ürün eklendi! Admin onayı bekleniyor. Onaylandıktan sonra yayınlanacak.");
        } else {
          alert("✅ Ürün eklendi");
        }
      }

      resetForm();
      refreshProducts();
    } catch (error) {
      console.error("Hata:", error);
      alert("❌ İşlem başarısız: " + (error.response?.data?.message || error.message));
    }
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
    setSelectedSubCategory(product.subCategoryId || "");

    setPreviewUrl(assetUrl(product.imageUrl));
    const subs = subCategories.filter(
      (sc) => sc.categoryId === product.categoryId
    );
    setFilteredSubs(subs);
    Promise.all([
      apiClient.get(`${API_URL}/Beden/byProduct/${product.id}`),
      apiClient.get(`${API_URL}/Numara/byProduct/${product.id}`),
    ]).then(([bedenRes, numaraRes]) => {
      setSelectedBedenler((bedenRes.data || []).map((item) => item.id));
      setSelectedNumaralar((numaraRes.data || []).map((item) => item.id));
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bu ürünü silmek istediğine emin misin?")) return;

    if (!userId) {
      alert("Kullanıcı bilgisi bulunamadı!");
      return;
    }

    try {
      await apiClient.delete(`${API_URL}/Product/${id}?userId=${userId}`);
      alert("🗑️ Ürün silindi");
      refreshProducts();
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("❌ Silme başarısız: " + (error.response?.data?.message || error.message));
    }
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
    setSelectedSubCategory("");
    setSelectedBedenler([]);
    setSelectedNumaralar([]);
    setEditingId(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewUrl(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    if (!userId) return;

    let carrier;
    let trackingNumber;
    if (newStatus === "Kargoda") {
      carrier = window.prompt("Kargo firması");
      trackingNumber = window.prompt("Takip numarası");
      if (!carrier || !trackingNumber) {
        alert("Kargoya vermek için firma ve takip numarası gerekli.");
        loadOrders();
        return;
      }
    }

    try {
      await apiClient.put(
        `${API_URL}/Order/${orderId}?sellerId=${userId}&userId=${userId}`,
        { status: newStatus, carrier, trackingNumber }
      );
      alert("✅ Sipariş durumu güncellendi");
      loadOrders();
    } catch (error) {
      console.error("Durum güncellenemedi:", error);
      alert("❌ Güncelleme başarısız: " + (error.response?.data?.message || error.message));
    }
  };

  if (role !== "Satıcı") {
    return (
      <div style={{ padding: "30px" }}>
        <p>🔐 Bu sayfaya erişim yetkiniz yok.</p>
      </div>
    );
  }

  return (
    <div className="admin-panel">
      <h1>🏪 Satıcı Paneli</h1>

      <h2>{editingId ? "✏️ Ürün Düzenle" : "➕ Yeni Ürün Ekle"}</h2>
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

      {/* Ürün Listesi — Hybrid Pagination */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "30px", flexWrap: "wrap", gap: "12px" }}>
        <h2 style={{ margin: 0 }}>📦 Ürünlerim</h2>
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
        <p style={{ padding: "20px", color: "#888" }}>Henüz ürün eklenmemiş.</p>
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
                <th>Onay</th>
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
                  <td>
                    {p.isApproved ? (
                      <span style={{ color: "#28a745", fontWeight: "bold" }}>✅ Onaylandı</span>
                    ) : (
                      <span style={{ color: "#ffc107", fontWeight: "bold" }}>⏳ Beklemede</span>
                    )}
                  </td>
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

      {/* Siparişler */}
      <h2>📜 Siparişlerim</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Müşteri</th>
            <th>Ürün</th>
            <th>Adet</th>
            <th>Toplam</th>
            <th>Durum</th>
            <th>Tarih</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td>{order.userName}</td>
              <td>{order.productName}</td>
              <td>{order.quantity}</td>
              <td>{order.totalPrice} ₺</td>
              <td>
                <select
                  value={order.status || "Beklemede"}
                  onChange={(e) =>
                    handleOrderStatusChange(order.id, e.target.value)
                  }
                >
                  <option value="Beklemede">Beklemede</option>
                  <option value="Hazırlanıyor">Hazırlanıyor</option>
                  <option value="Kargoda">Kargoda</option>
                  <option value="Teslim Edildi">Teslim Edildi</option>
                  <option value="İptal">İptal</option>
                </select>
              </td>
              <td>
                {new Date(order.orderDate).toLocaleDateString("tr-TR")}
              </td>
              <td>-</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SellerPanel;

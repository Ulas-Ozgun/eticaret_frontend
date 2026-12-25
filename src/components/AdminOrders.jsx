import React, { useEffect, useState } from "react";
import {
  deleteOrder,
  getAllOrders,
  updateOrderStatus,
} from "../services/OrderService.js";
import "./AdminOrders.css";
import { getRole, getUserId, isLoggedIn } from "../services/session.js";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null); // 🔹 Modal için seçilen sipariş
  const isAdmin = isLoggedIn() && getRole() === "Admin" && !!getUserId();

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    fetchOrders();
  }, [isAdmin]);

  const fetchOrders = async () => {
    try {
      const data = await getAllOrders();
      setOrders(data);
      setLoading(false);
    } catch (error) {
      console.error("Siparişleri çekerken hata:", error);
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    let shipping = {};
    if (newStatus === "Kargoda") {
      const carrier = window.prompt("Kargo firması");
      const trackingNumber = window.prompt("Takip numarası");
      if (!carrier || !trackingNumber) {
        setMessage("Kargoya vermek için firma ve takip numarası gerekli.");
        fetchOrders();
        return;
      }
      shipping = { carrier, trackingNumber };
    }

    try {
      await updateOrderStatus(id, newStatus, null, shipping);
      setMessage("✅ Sipariş durumu güncellendi.");
      fetchOrders();
    } catch (error) {
      console.error("Durum güncellenemedi:", error);
      setMessage(error.response?.data?.message || "❌ Güncelleme başarısız.");
      fetchOrders();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bu siparişi silmek istediğine emin misin?")) return;
    try {
      await deleteOrder(id);
      setMessage("🗑️ Sipariş silindi.");
      fetchOrders();
    } catch (error) {
      console.error("Silme hatası:", error);
      setMessage("❌ Silme başarısız.");
    }
  };

  const handleShowDetails = (order) => {
    setSelectedOrder(order);
  };

  const closeModal = () => {
    setSelectedOrder(null);
  };

  if (!isAdmin) {
    return (
      <h2 style={{ padding: 50, color: "red" }}>🚫 Bu sayfaya erişimin yok</h2>
    );
  }

  if (loading) return <p>Yükleniyor...</p>;

  return (
    <div className="admin-orders-container">
      <h2>📦 Sipariş Kontrol Paneli</h2>
      <p className="status-message">{message}</p>

      <table className="orders-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Kullanıcı</th>
            <th>Ürün</th>
            <th>Adet</th>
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
              <td>
                <select
                  value={order.status || "Beklemede"}
                  onChange={(e) => handleStatusChange(order.id, e.target.value)}
                >
                  <option value="Beklemede">Beklemede</option>
                  <option value="Hazırlanıyor">Hazırlanıyor</option>
                  <option value="Kargoda">Kargoda</option>
                  <option value="Teslim Edildi">Teslim Edildi</option>
                  <option value="İptal">İptal</option>
                </select>
              </td>
              <td>{new Date(order.orderDate).toLocaleDateString()}</td>
              <td>
                <button
                  className="btn-detail"
                  onClick={() => handleShowDetails(order)}
                >
                  🔍 Detay
                </button>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(order.id)}
                >
                  🗑️ Sil
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* 🔹 Modal */}
      {selectedOrder && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>🧾 Sipariş Detayı</h3>
            <p>
              <strong>ID:</strong> {selectedOrder.id}
            </p>
            <p>
              <strong>Kullanıcı:</strong>{" "}
              {selectedOrder.userName || "Bilinmiyor"}
            </p>
            <p>
              <strong>E-posta:</strong> {selectedOrder.userEmail || "—"}
            </p>
            <p>
              <strong>Ürün:</strong>{" "}
              {selectedOrder.productName || "Silinmiş Ürün"}
            </p>
            <p>
              <strong>Fiyat:</strong> {selectedOrder.productPrice} ₺
            </p>
            <p>
              <strong>Adet:</strong> {selectedOrder.quantity}
            </p>
            <p>
              <strong>Toplam:</strong> {selectedOrder.totalPrice} ₺
            </p>
            <p>
              <strong>Durum:</strong> {selectedOrder.status}
            </p>
            <p>
              <strong>Kargo:</strong>{" "}
              {selectedOrder.trackingNumber
                ? `${selectedOrder.carrier} / ${selectedOrder.trackingNumber}`
                : "Henüz yok"}
            </p>
            <p>
              <strong>Kargo ücreti:</strong> {selectedOrder.shippingFee || 0} ₺
            </p>
            <p>
              <strong>Tarih:</strong>{" "}
              {new Date(selectedOrder.orderDate).toLocaleString()}
            </p>
            <div className="modal-buttons">
              <button className="btn-close" onClick={closeModal}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;

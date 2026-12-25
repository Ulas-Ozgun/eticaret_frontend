import React, { useCallback, useEffect, useState } from "react";
import { cancelOrder, getUserOrders } from "../services/OrderService.js";
import "./OrdersPage.css";

import { assetUrl } from "../config/api.js";
import { getUserId, isLoggedIn } from "../services/session.js";

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const userId = getUserId();
  const loggedIn = isLoggedIn();

  const loadOrders = useCallback(async () => {
    try {
      const data = await getUserOrders(userId);
      setOrders(data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Siparişler yüklenemedi.");
    }
  }, [userId]);

  useEffect(() => {
    if (loggedIn) {
      loadOrders();
    }
  }, [loggedIn, loadOrders]);

  const handleCancel = async (orderId) => {
    if (!window.confirm("Siparişi iptal etmek istediğine emin misin?")) return;
    try {
      await cancelOrder(orderId);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || "Sipariş iptal edilemedi.");
    }
  };

  if (!loggedIn) {
    return <p style={{ padding: "30px" }}>Lütfen giriş yapın.</p>;
  }

  return (
    <div className="orders-container">
      <h1 className="orders-title">Siparişlerim</h1>
      {error && <p>{error}</p>}

      {orders.length === 0 ? (
        <p>Siparişiniz bulunmuyor</p>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div className="order-card" key={order.id}>
              <img
                src={
                  !order.product?.imageUrl
                    ? "https://via.placeholder.com/120"
                    : assetUrl(order.product.imageUrl)
                }
                alt={order.product?.name}
                className="order-image"
              />
              <div className="order-info">
                <h3>{order.product?.name}</h3>
                <p>Fiyat: {order.product?.price} ₺</p>
                <p>Adet: {order.quantity}</p>

                {order.size && order.size !== "" && (
                  <p>
                    {Number.isNaN(Number(order.size))
                      ? `Beden: ${order.size}`
                      : `Numara: ${order.size}`}
                  </p>
                )}

                <p>Toplam: {order.totalPrice} ₺</p>
                {Number(order.shippingFee) > 0 && (
                  <p>Kargo: {Number(order.shippingFee).toFixed(2)} ₺</p>
                )}
                <p className="order-status">
                  Durum: <b>{order.status || "Beklemede"}</b>
                </p>
                {order.trackingNumber && (
                  <p>
                    Kargo takip: {order.carrier} / {order.trackingNumber}
                  </p>
                )}
                {order.address && (
                  <p>
                    Teslimat: {order.shippingName}, {order.address}, {order.city}
                  </p>
                )}
                <p>
                  Tarih: {new Date(order.orderDate).toLocaleString("tr-TR")}
                </p>
                {order.status === "Beklemede" && (
                  <button type="button" onClick={() => handleCancel(order.id)}>
                    Siparişi iptal et
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default OrdersPage;

import React, { useCallback, useEffect, useState } from "react";
import {
  getCart,
  purchaseCart,
  removeCartItem,
  updateCartItem,
} from "../services/CartService.js";
import { assetUrl } from "../config/api.js";
import { getUserId, isLoggedIn } from "../services/session.js";
import { Link } from "react-router-dom";
import "./CartPage.css";

function CartPage() {
  const [cartItems, setCartItems] = useState([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [shippingFee, setShippingFee] = useState(0);
  const [freeShippingMinimum, setFreeShippingMinimum] = useState(750);
  const [showPopup, setShowPopup] = useState(false);
  const [error, setError] = useState("");
  const [acceptedDemo, setAcceptedDemo] = useState(false);
  const [checkout, setCheckout] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    paymentMethod: "KapidaOdeme",
  });

  const userId = getUserId();
  const loggedIn = isLoggedIn();

  const calculateTotal = (items) => {
    const total = items.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
    setTotalPrice(total);
  };

  const loadCart = useCallback(async () => {
    try {
      const data = await getCart(userId);
      setCartItems(data.cartItems || []);
      calculateTotal(data.cartItems || []);
      setShippingFee(Number(data.shippingFee || 0));
      setFreeShippingMinimum(Number(data.freeShippingMinimum || 750));
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Sepet yüklenemedi.");
    }
  }, [userId]);

  useEffect(() => {
    if (loggedIn) loadCart();
  }, [loggedIn, loadCart]);

  const removeItem = async (itemId) => {
    try {
      await removeCartItem(itemId);
      await loadCart();
    } catch (err) {
      setError(err.response?.data?.message || "Ürün silinemedi.");
    }
  };

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;

    const item = cartItems.find((i) => i.id === itemId);
    if (!item) return;
    if (item.product.stock && newQuantity > item.product.stock) {
      setError(`Stok yetersiz. En fazla ${item.product.stock} adet.`);
      return;
    }

    try {
      await updateCartItem(itemId, item.product.id, newQuantity);
      await loadCart();
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Miktar güncellenemedi.");
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!acceptedDemo) {
      setError("Demo sipariş için uyarıyı onaylayın. Gerçek telefon ve adres yazmayın.");
      return;
    }
    try {
      const data = await purchaseCart(userId, checkout);
      alert(data.message || "Satın alma işlemi başarılı");
      setShowPopup(true);
      setCartItems([]);
      setTotalPrice(0);
      setShippingFee(0);
      setTimeout(() => setShowPopup(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Satın alma sırasında bir hata oluştu.");
    }
  };

  if (!loggedIn) {
    return (
      <div className="cart-container">
        <h1 className="cart-title">Sepetim</h1>
        <p className="checkout-note">
          Bu bir demo sipariştir. Kart bilgisi istenmez ve tahsilat yapılmaz.
          Sipariş kaydı oluşur; teslimat yapılmaz. Gerçek telefon ve adres yazmayın.
        </p>
        <p className="empty-cart">Lütfen önce giriş yapın</p>
      </div>
    );
  }

  return (
    <div className="cart-container">
      <h1 className="cart-title">Sepetim</h1>
      <p className="checkout-note">
        Bu bir demo sipariştir. Kart bilgisi istenmez ve tahsilat yapılmaz.
        Sipariş kaydı oluşur; teslimat yapılmaz. Gerçek telefon ve adres yazmayın.
      </p>
      {error && <p className="empty-cart">{error}</p>}

      {cartItems.length === 0 ? (
        <p className="empty-cart">Sepetiniz boş</p>
      ) : (
        <>
          <div className="cart-grid">
            {cartItems.map((item) => (
              <div className="cart-item" key={item.id}>
                <img
                  src={
                    !item.product.imageUrl
                      ? "https://via.placeholder.com/120"
                      : assetUrl(item.product.imageUrl)
                  }
                  alt={item.product.name}
                  className="cart-image"
                />

                <div className="cart-info">
                  <h3>{item.product.name}</h3>
                  <p>{item.product.description}</p>
                  {item.size && (
                    <p className="cart-size">
                      {Number.isNaN(Number(item.size))
                        ? `Beden: ${item.size}`
                        : `Numara: ${item.size}`}
                    </p>
                  )}
                  <span className="cart-price">{item.product.price} ₺</span>
                </div>

                <div className="cart-actions">
                  <div className="quantity-controls">
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                      +
                    </button>
                  </div>
                  <button className="remove-btn" onClick={() => removeItem(item.id)}>
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form className="cart-summary" onSubmit={handleCheckout}>
            <h2>
              Ürünler: <span>{totalPrice.toFixed(2)} ₺</span>
            </h2>
            <p>
              Kargo: {shippingFee === 0 ? "Ücretsiz" : `${shippingFee.toFixed(2)} ₺`}
            </p>
            <p>
              {totalPrice < freeShippingMinimum
                ? `${freeShippingMinimum.toFixed(0)} ₺ üzeri siparişte kargo ücretsiz.`
                : "Bu siparişte kargo ücretsiz."}
            </p>
            <h2>
              Toplam: <span>{(totalPrice + shippingFee).toFixed(2)} ₺</span>
            </h2>
            <p className="checkout-note">
              Bu bir demo sipariştir. Kart bilgisi istenmez ve tahsilat yapılmaz.
              Sipariş kaydı oluşur; teslimat yapılmaz. Gerçek telefon ve adres yazmayın,
              örnek bilgi girin. Ayrıntı için <Link to="/kvkk">KVKK</Link> metnine bakın.
            </p>
            <input
              placeholder="Ad Soyad"
              value={checkout.fullName}
              onChange={(e) => setCheckout({ ...checkout, fullName: e.target.value })}
              required
            />
            <input
              placeholder="Telefon"
              value={checkout.phone}
              onChange={(e) => setCheckout({ ...checkout, phone: e.target.value })}
              required
            />
            <input
              placeholder="Şehir"
              value={checkout.city}
              onChange={(e) => setCheckout({ ...checkout, city: e.target.value })}
              required
            />
            <textarea
              placeholder="Açık adres"
              value={checkout.address}
              onChange={(e) => setCheckout({ ...checkout, address: e.target.value })}
              required
            />
            <select
              value={checkout.paymentMethod}
              onChange={(e) => setCheckout({ ...checkout, paymentMethod: e.target.value })}
            >
              <option value="KapidaOdeme">Kapıda ödeme (demo)</option>
              <option value="Kart">Kart (demo)</option>
            </select>
            <label className="checkout-check">
              <input
                type="checkbox"
                checked={acceptedDemo}
                onChange={(e) => setAcceptedDemo(e.target.checked)}
              />
              <span>Demo sipariş olduğunu ve teslimat yapılmayacağını okudum.</span>
            </label>
            <button className="checkout-btn" type="submit">
              Siparişi tamamla
            </button>
          </form>
        </>
      )}

      {showPopup && (
        <div className="popup-overlay">
          <div className="popup">
            <div className="checkmark">OK</div>
            <h2>Demo siparişiniz kaydedildi</h2>
            <p>Gerçek ödeme alınmadı. Bu sipariş teslim edilmeyebilir.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default CartPage;

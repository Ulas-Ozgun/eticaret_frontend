import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ProductList from "./components/ProductList";
import CartPage from "./components/CartPage";
import Login from "./components/Login";
import Register from "./components/Register";
import FavoritesPage from "./components/FavoritesPage";
import ProductDetail from "./components/ProductDetail";
import OrdersPage from "./components/OrdersPage";
import Navbar from "./components/Navbar";
import AdminPanel from "./components/AdminPanel";
import AdminOrders from "./components/AdminOrders";
import SellerPanel from "./components/SellerPanel";
import VisualSearch from "./components/VisualSearch";
import RequireRole from "./components/RequireRole";
import GuestOnly from "./components/GuestOnly";
import NotFoundPage from "./components/NotFoundPage";
import ProfilePage from "./components/ProfilePage";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";
import SellerApply from "./components/SellerApply";
import LegalPage from "./components/LegalPage";
import ContactPage from "./components/ContactPage";
import Footer from "./components/Footer";
import SiteIntro from "./components/SiteIntro";
import "./App.css";
import "./theme.css";

function App() {
  return (
    <>
      <SiteIntro />
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<ProductList />} />
        <Route path="/cart" element={<CartPage />} />
        <Route
          path="/login"
          element={
            <GuestOnly>
              <Login />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <Register />
            </GuestOnly>
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/seller-apply" element={<SellerApply />} />
        <Route
          path="/admin-panel"
          element={
            <RequireRole role="Admin">
              <AdminPanel />
            </RequireRole>
          }
        />
        <Route
          path="/admin-orders"
          element={
            <RequireRole role="Admin">
              <AdminOrders />
            </RequireRole>
          }
        />
        <Route
          path="/seller-panel"
          element={
            <RequireRole role="Satıcı">
              <SellerPanel />
            </RequireRole>
          }
        />
        <Route path="/visual-search" element={<VisualSearch />} />
        <Route path="/kvkk" element={<LegalPage />} />
        <Route path="/gizlilik" element={<LegalPage />} />
        <Route path="/mesafeli-satis" element={<LegalPage />} />
        <Route path="/iade" element={<LegalPage />} />
        <Route path="/iletisim" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </Router>
    </>
  );
}

export default App;

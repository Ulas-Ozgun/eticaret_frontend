import { Link } from "react-router-dom";
import "./Footer.css";

function Footer() {
  return (
    <footer className="site-footer">
      <p>ÖZGÜN SHOP bitirme projesi</p>
      <p className="footer-note">
        Demo mağaza. Sipariş verilebilir. Gerçek ödeme alınmaz; siparişler teslim edilmez.
        Gerçek telefon ve adres yazmayın.
      </p>
      <nav>
        <Link to="/kvkk">KVKK</Link>
        <Link to="/gizlilik">Gizlilik</Link>
        <Link to="/mesafeli-satis">Mesafeli satış</Link>
        <Link to="/iade">İade</Link>
        <Link to="/iletisim">İletişim</Link>
      </nav>
    </footer>
  );
}

export default Footer;

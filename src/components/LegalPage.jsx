import { Link, useLocation } from "react-router-dom";
import "./LegalPage.css";

const pages = {
  "/kvkk": {
    title: "KVKK Aydınlatma Metni",
    body: [
      "ÖZGÜN SHOP bir bitirme projesi demo mağazasıdır. Veri sorumlusu site işletmecisidir. Talepler İletişim sayfasından iletilir.",
      "İşlenen veriler: ad, e-posta, şifre özeti, telefon, şehir, teslimat adresi, sipariş, sepet, favori, yorum ve iletişim formu mesajı. Görsel aramada yüklenen fotoğraf yalnızca arama için işlenir, dosya olarak saklanmaz.",
      "Amaçlar: hesap açmak, oturum açmak, demo siparişi kaydetmek, şifre sıfırlamak, iletişime yanıt vermek ve kötüye kullanımı sınırlamak. Hukuki sebepler sözleşmenin kurulması, meşru menfaat ve gerektiğinde açık rızadır.",
      "Şifreler düz metin olarak saklanmaz. Kart numarası istenmez ve saklanmaz.",
      "Veriler barındırma için Avrupa’daki sunucuda tutulur. Şifre sıfırlama e-postası Gmail üzerinden gider. Ürün yorumu özeti üretilirse yorum metni Google Gemini hizmetine gönderilebilir. Ürün görselleri Unsplash’ten yüklendiği için tarayıcı bu hizmete bağlanabilir.",
      "Veriler satılmaz. Yasal zorunluluk dışında pazarlama amacıyla üçüncü kişilere verilmez.",
      "Hesap ve sipariş kayıtları, silme talebi gelene veya proje yayını sona erene kadar tutulur. Şifre sıfırlama bağlantısı 30 dakika geçerlidir.",
      "KVKK kapsamındaki erişim, düzeltme, silme ve itiraz talepleri için İletişim sayfasını kullanın. Gerçek telefon ve adres yazmayın; demo için örnek bilgi kullanın.",
    ],
  },
  "/gizlilik": {
    title: "Gizlilik Politikası",
    body: [
      "Oturum, güvenli çerez ve tarayıcı oturumu ile tutulur. Bu çerez giriş yapmak için gereklidir.",
      "Bu site demo mağazadır. Sipariş verilebilir. Kart numarası istenmez, saklanmaz ve tahsilat yapılmaz.",
      "Oluşan siparişler teslim edilmez. Gerçek telefon numarası ve açık adres girmeyin.",
      "Şifre sıfırlama bağlantısı yalnızca hesabın e-posta adresine gönderilir.",
      "İletişim formuna yazılan mesajlar site işletmecisi tarafından okunur.",
      "Ayrıntılar için KVKK Aydınlatma Metni’ne bakın.",
    ],
  },
  "/mesafeli-satis": {
    title: "Mesafeli Satış Bilgilendirmesi",
    body: [
      "ÖZGÜN SHOP bir bitirme projesi demo mağazasıdır. Bu bir gerçek satış değildir.",
      "Sipariş, sepetteki ürünler ve form bilgileri onaylanınca kayıt olarak oluşur.",
      "Gerçek ödeme alınmaz. Kapıda ödeme ve kart seçenekleri demo amaçlıdır; kart numarası istenmez.",
      "Ürün teslimatı yapılmaz. Sipariş durumu yalnızca proje gösterimi için güncellenebilir.",
    ],
  },
  "/iade": {
    title: "İade ve İptal",
    body: [
      "Bu sitede gerçek satış ve tahsilat yoktur. Demo siparişler teslim edilmez.",
      "Beklemedeki sipariş, Siparişlerim sayfasından iptal edilebilir. İptalde stok geri eklenir.",
      "İade, sipariş veya kişisel veri sorusu için İletişim sayfası kullanılabilir.",
    ],
  },
};

function LegalPage() {
  const { pathname } = useLocation();
  const page = pages[pathname];

  if (!page) {
    return (
      <div className="legal-page">
        <h1>Sayfa bulunamadı</h1>
        <Link to="/">Ana sayfa</Link>
      </div>
    );
  }

  return (
    <article className="legal-page">
      <h1>{page.title}</h1>
      {page.body.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <p>
        <Link to="/iletisim">İletişim</Link>
        {" · "}
        <Link to="/kvkk">KVKK</Link>
        {" · "}
        <Link to="/gizlilik">Gizlilik</Link>
      </p>
    </article>
  );
}

export default LegalPage;

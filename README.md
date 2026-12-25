# ÖZGÜN SHOP

ÖZGÜN SHOP, bitirme projesi olarak geliştirilmiş bir e-ticaret uygulamasıdır. Ürün kataloğu, sepet, demo sipariş, favori, yorum, satıcı ve admin paneli ile fotoğraftan ürün bulma içerir.

Canlı demo: [https://ozgunshop.com](https://ozgunshop.com)

Bu depo arayüzdür. API ayrı depodadır: [eticaret_backend](https://github.com/Ulas-Ozgun/eticaret_backend)

Site bir gösterim mağazasıdır. Karttan ücret alınmaz, kargo çıkmaz. Sipariş akışı denenebilir; gerçek satış yapılmaz.

## Depolar

| Parça | Teknoloji | Depo |
| --- | --- | --- |
| Arayüz | React 19, Vite 7 | bu repo |
| API | ASP.NET Core 8 | [eticaret_backend](https://github.com/Ulas-Ozgun/eticaret_backend) |
| Veritabanı | PostgreSQL + pgvector | API ile birlikte |
| Görsel arama | CLIP `clip-ViT-B-32` FastAPI | API içindeki `ai_service` |
| Yorum özeti | Google Gemini | API |

Canlı ortamda site ve API aynı alan adında çalışır. Nginx `/api`, `/images` ve `/slider-images` isteklerini API'ye iletir.

## Canlı sitede deneme

1. Ana sayfada kataloğu gez, ara, sırala ve indirimli ürünlere bak.
2. Bir ürüne gir; beden veya numara, stok, benzer ürünler ve yorumları gör.
3. Kayıt ol. Kayıtta KVKK onayı ve kısa bir doğrulama sorusu vardır.
4. Giriş yap. Sepete ekle, favorile, sipariş ver.
5. Siparişte gerçek telefon, adres veya kart bilgisi yazma. Örnek bilgi kullan.
6. Görsel arama için giriş gerekir. Fotoğraf yükle veya kameradan çek; benzer ürünler listelenir.
7. Satıcı olmak için hesaptan başvuru yap. Başvuruyu admin onaylar.
8. İletişim, KVKK, gizlilik, mesafeli satış ve iade sayfaları alt bilgidedir.

Admin ve satıcı hesapları herkese açık değildir. Şifreler bu depoda tutulmaz.

## Roller

| Rol | Ne yapar |
| --- | --- |
| Ziyaretçi | Kataloğu, ürün detayını, yorumları ve yasal sayfaları görür. Sepet, favori, sipariş ve görsel arama için giriş gerekir. |
| User | Alışveriş yapar, siparişlerini görür, yorum yazar, profilini günceller, satıcı başvurusu yapar. |
| Satıcı | Kendi ürünlerini ekler ve düzenler, kendi ürünlerinin sipariş durumunu ilerletir. |
| Admin | Ürün, satıcı başvurusu, sipariş, yorum, kullanıcı ve iletişim mesajlarını yönetir. |

Yetki yalnızca arayüzde gizlenmez. API her korumalı istekte rolü ve kullanıcıyı kontrol eder.

## Özellikler

### Katalog

- Ana sayfada vitrin, kaydırıcı, indirimli ürünler ve son bakılanlar vardır.
- Ürünler kategoriye göre süzülür, ada göre aranır ve sıralanır.
- Liste sayfalama ve kaydırınca yükleme ile gelir.
- Yalnızca admin onaylı ürünler mağazada görünür.
- Stok biten ürün tükendi görünür.
- Fiyat düşünce eski fiyat indirim olarak gösterilir.

### Ürün detayı

- Görsel, açıklama, fiyat, stok, satıcı adı ve kategori bilgisi gösterilir.
- Giyimde beden, ayakkabıda numara seçilir.
- Benzer ürünler aynı kategoriden gelir.
- Yorumlar herkese açıktır. Yorum yazmak için ürünün iptal edilmemiş bir siparişi gerekir. Aynı ürüne bir kez yorum yazılır. Puan 1 ile 5 arasındadır.
- Yeterli yorum birikince Gemini kısa bir yorum özeti üretebilir. Özet yoksa sayfa yine açılır.

### Hesap

- Kayıt, giriş, çıkış, profil adı ve şifre değiştirme vardır.
- Şifre en az 8 karakter olmalıdır.
- Şifremi unuttum bağlantısı e-postaya gider ve 30 dakika geçerlidir. Kayıtlı olmayan e-posta için de aynı genel mesaj döner.
- Giriş yapılmışken giriş ve kayıt sayfaları tekrar açılmaz.
- Admin, satıcı ve kullanıcı panelleri yanlış rolle açılamaz.

### Kayıtta bot kontrolü

- KVKK metni onaylanmadan kayıt tamamlanmaz.
- Kayıt öncesi toplama sorusu sorulur. Soru tek kullanımlıktır ve süresi vardır.
- Formda gizli bir alan vardır. Bu alan doldurulursa kayıt reddedilir.
- Giriş, kayıt ve şifre işlemleri istek sınırına tabidir.

### Sepet ve demo sipariş

- Sepet kullanıcıya aittir. Başkasının sepeti okunamaz veya satın alınamaz.
- Adet güncellenir, ürün silinir, sepet boşaltılır.
- Onaysız veya silinmiş ürün satın alınamaz. Stok yetmezse sipariş oluşmaz.
- Sipariş sırasında stok işlem içinde düşülür.
- 750 TL altındaki sepette kargo ücreti eklenir. Bu tutar ve üzeri ücretsizdir. Ücretler ayardan değişebilir.
- Ödeme yöntemi kapıda ödeme veya kart olarak kaydedilir. Kart numarası istenmez ve tahsilat yapılmaz.
- Sipariş öncesi demo onayı istenir. Gerçek kişisel veri yazılmaması belirtilir.
- Kullanıcı yalnızca beklemedeki kendi siparişini iptal edebilir. İptalde stok geri gelir.

### Sipariş durumu

Sıra sabittir:

`Beklemede` → `Hazırlanıyor` → `Kargoda` → `Teslim Edildi`

- Beklemede ve hazırlanıyor durumundan iptal edilebilir.
- Kargoda durumundan iptal edilemez; teslim edilebilir.
- Teslim edilen veya iptal edilen sipariş yeniden açılamaz.
- Kargoya verirken kargo firması ve en az 6 karakterlik takip numarası gerekir.
- Durum değişince alıcıya e-posta gider.

Satıcı yalnızca kendi ürününün siparişini günceller. Admin tüm siparişleri görür.

### Favori ve son bakılanlar

- Giriş yapan kullanıcı ürünü favoriye ekler veya çıkarır.
- Favori listesi ayrı sayfada durur.
- Ürün detayı açılınca son bakılanlara yazılır ve ana sayfada gösterilir.

### Görsel arama

- Fotoğraf yüklenir veya kamera ile çekilir.
- Görsel en fazla 5 MB olabilir. jpg, jpeg, png, webp ve gif kabul edilir.
- API görseli CLIP ile vektöre çevirir, pgvector ile onaylı ürünler arasında benzerlerini bulur.
- Yüklenen fotoğraf arama için işlenir, ürün görseli olarak saklanmaz.
- Görsel arama servisi kapalıysa site geri kalanıyla çalışmaya devam eder.

### Satıcı başvurusu

1. Normal kullanıcı satıcı başvurusu gönderir.
2. Başvuru admin panelinde bekler.
3. Admin onaylarsa hesap `Satıcı` olur. Reddedilirse kullanıcı olarak kalır.
4. Admin veya mevcut satıcı yeniden başvuramaz.

### Satıcı ürün ekleme ve admin onayı

Bu akış bilerek iki adımlıdır.

1. Satıcı kendi panelinden ürün ekler: ad, açıklama, fiyat, stok, kategori, beden veya numara ve görsel.
2. Satıcının eklediği ürün `onay bekliyor` durumunda kaydolur. Mağazada, aramada ve satın almada görünmez.
3. Admin bekleyen ürünleri görür, tek tek veya toplu onaylar, ya da reddeder.
4. Onaylanan ürün kataloğa düşer.
5. Satıcı kendi ürününü sonradan düzenlerse ürün yeniden onaya düşer. Admin onayı olmadan değişiklik yayına çıkmaz.
6. Satıcı yalnızca kendi ürününü düzenler veya siler. Başka satıcının ürününe dokunamaz.
7. Admin eklediği ürün doğrudan yayına alınabilir.

### Admin paneli

- Bekleyen ürünleri onaylama ve reddetme
- Satıcı başvurularını onaylama ve reddetme
- Ürün ekleme, düzenleme ve silme
- Kullanıcı listesi
- Tüm siparişler ve durum güncelleme
- Yorumları görme
- İletişim formundan gelen mesajları görme

İletişim mesajı hem kaydedilir hem de yapılandırılmış iletişim adresine e-posta olarak gider.

### Yasal sayfalar ve iletişim

- KVKK aydınlatma metni
- Gizlilik politikası
- Mesafeli satış bilgilendirmesi
- İade bilgilendirmesi
- İletişim formu

Bu metinler demo mağaza içindir. Gerçek ticari satış vaadi vermez.

## Güvenlik

- Şifreler BCrypt ile saklanır. Düz metin şifre tutulmaz.
- Oturum JWT ile yürür. Token `HttpOnly` çerezde durur. Canlıda çerez `Secure` işaretlenir.
- Token ayrıca yanıtta da dönebilir; korumalı istekler çerez veya `Authorization` başlığı ile gider.
- Sepet, sipariş, favori ve profil işlemleri giriş yapan kullanıcının kendi kaydıyla sınırlıdır.
- Admin kullanıcı listesi, bekleyen ürünler, satıcı başvuruları ve iletişim mesajları yalnızca admin rolüne açıktır.
- İlk admin hesabı yalnızca sistemde hiç admin yokken ve kurulum anahtarı ile oluşturulur. Anahtar repoda yoktur.
- Canlı ortamda API, zayıf veya örnek JWT, veritabanı, SMTP ve görsel arama anahtarlarıyla açılmaz.
- Veritabanı şifresi, JWT anahtarı, SMTP şifresi, Gemini anahtarı ve görsel arama anahtarı ortam değişkenindedir. `.env` dosyaları git tarafından yok sayılır.
- Canlıda Swagger kapalıdır.
- Nginx nokta ile başlayan dosyaları vermez. `/.env` gibi yollar dışarı açılmaz.
- Görsel yüklemede uzantı, tür ve 5 MB sınırı vardır. Dosya adı rastgele üretilir.
- Giriş denemeleri, görsel arama ve genel API istekleri dakikalık sınıra bağlıdır.
- Şifre sıfırlama jetonu veritabanında düz tutulmaz; süresi dolunca kullanılamaz.
- Ürün yanıtlarında satıcının e-postası ve şifresi dönmez.
- HTTPS canlıda alan adı üzerinden çalışır.

Repoya anahtar, sunucu şifresi veya gerçek kullanıcı verisi koyma. Yerel gizli değerler için `.env.example` ve backend `appsettings.json` içindeki yer tutucular yeterlidir.

## Yerel çalıştırma

Gerekenler: Node.js 20, .NET 8 SDK, PostgreSQL ve pgvector. Görsel arama için ayrıca Python ve CLIP servisi gerekir.

### 1. API

Backend README'deki adımlarla API'yi `http://localhost:5103` üzerinde başlat.

### 2. Arayüz

```powershell
copy .env.example .env
npm install
npm run dev
```

Arayüz `http://localhost:5173` adresinde açılır. `.env` içindeki `VITE_API_ORIGIN` yerel API adresini göstermelidir.

### 3. Görsel arama

CLIP servisi `http://127.0.0.1:8000` üzerinde çalışmalı ve API'deki görsel arama anahtarı ile aynı anahtarı kullanmalıdır. Servis yoksa diğer özellikler çalışır, görsel arama yanıt vermez.

## Docker ile yayın

`deploy` klasörü PostgreSQL, API, arayüz, Caddy ve isteğe bağlı CLIP servisini ayağa kaldırır.

```powershell
copy deploy\env.example deploy\.env
```

`deploy\.env` içine kendi uzun şifrelerini yaz. Bu dosyayı commit etme. Görsel arama için `EMBED_ENABLED=true` yap ve compose'u `visual` profiliyle başlat.

Yerel denemede alan adı `localhost` kalabilir. Canlıda alan adı, HTTPS ve gerçek SMTP `deploy\.env` üzerinden verilir. Üretim sırları yalnızca sunucuda durur.

## Ortam değişkenleri

Arayüz:

- `VITE_API_ORIGIN`: API kök adresi. Canlı build'de boş bırakılır; site kendi alan adını kullanır.

API ve yayın için gerekenler backend README'de ve `deploy/env.example` içinde yer tutucu olarak yazılıdır. Gerçek değerler örnek dosyaya yazılmaz.

## Proje yapısı

```text
src/components     sayfalar ve paneller
src/services       API çağrıları
src/config         API adresi
deploy             Docker, Caddy ve örnek ortam dosyası
nginx.conf         canlı arayüz ve API yönlendirmesi
```

## Bilinen sınırlar

- Bu bir demo mağazadır. Ödeme alınmaz, ürün gönderilmez.
- Katalogdaki ürün görsellerinin önemli kısmı dış kaynak bağlantısıdır. Ticari kullanım hakkı bu proje ile verilmiş sayılmaz.
- Gemini anahtarı yoksa yorum özeti üretilmez.
- CLIP kapalıysa görsel arama çalışmaz.
- Canlı sitede test için gerçek kimlik, telefon, adres veya kart bilgisi kullanma.

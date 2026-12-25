import React, { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL, assetUrl } from "../config/api.js";
import { getToken, isLoggedIn } from "../services/session.js";
import "./VisualSearch.css";

const SEARCH_URL = `${API_URL}/Product/search-by-image`;

function formatTry(price) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 2,
  }).format(price);
}

function parseSearchResponse(text) {
  const data = JSON.parse(text);
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.products)) {
    return data.products;
  }
  return [];
}

function VisualSearch() {
  const navigate = useNavigate();
  const previewUrlRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
    setCameraStarting(false);
  }, []);

  const uploadSearch = useCallback(
    async (file) => {
      if (!file) return;

      stopCamera();

      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      const objectUrl = URL.createObjectURL(file);
      previewUrlRef.current = objectUrl;
      setPreviewUrl(objectUrl);
      setLoading(true);
      setResults([]);
      setHasSearched(false);
      setError(null);

      const formData = new FormData();
      formData.append("image", file);

      if (!isLoggedIn()) {
        setError("Görsel arama için giriş yapmalısınız.");
        setLoading(false);
        return;
      }

      try {
        const token = getToken();
        const response = await fetch(SEARCH_URL, {
          method: "POST",
          body: formData,
          credentials: "include",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        const text = await response.text();
        if (!response.ok) {
          let msg = `Sunucu hatası (${response.status})`;
          try {
            const err = JSON.parse(text);
            if (err?.message) msg = String(err.message);
          } catch {
            /* ignore */
          }
          throw new Error(msg);
        }

        const list = parseSearchResponse(text);
        setResults(list);
        setHasSearched(true);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Arama başarısız";
        setError(message);
        setResults([]);
        setHasSearched(false);
      } finally {
        setLoading(false);
      }
    },
    [stopCamera]
  );

  const startCamera = () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Tarayıcınız kamera erişimini desteklemiyor.");
      return;
    }

    setError(null);
    setIsCameraOpen(true);
  };

  useEffect(() => {
    if (!isCameraOpen) return undefined;

    let cancelled = false;
    let activeStream = null;

    const openCamera = async () => {
      setCameraStarting(true);

      try {
        activeStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });

        if (cancelled) {
          activeStream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = activeStream;

        const video = videoRef.current;
        if (!video) {
          console.error(
            "[VisualSearch] video ref bulunamadı — getUserMedia başarılı ama <video> henüz mount olmamış."
          );
          return;
        }

        video.srcObject = activeStream;
        await video.play();
      } catch (e) {
        console.error("[VisualSearch] getUserMedia hatası:", e);
        if (e instanceof DOMException) {
          console.error("[VisualSearch] Hata adı (name):", e.name);
          console.error("[VisualSearch] Hata mesajı (message):", e.message);
        } else if (e instanceof Error) {
          console.error("[VisualSearch] Hata adı (name):", e.name);
          console.error("[VisualSearch] Hata mesajı (message):", e.message);
        }

        const message =
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "Kamera kullanımı için izin gerekli."
            : e instanceof DOMException && e.name === "NotFoundError"
              ? "Kamera bulunamadı."
              : "Kamera açılamadı. Lütfen tekrar deneyin.";
        setError(message);
        setIsCameraOpen(false);
      } finally {
        if (!cancelled) setCameraStarting(false);
      }
    };

    openCamera();

    return () => {
      cancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isCameraOpen]);

  const captureAndSearch = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      console.error("[VisualSearch] Kamera hazır değil:", {
        hasVideo: !!video,
        hasCanvas: !!canvas,
        readyState: video?.readyState,
        videoWidth: video?.videoWidth,
        videoHeight: video?.videoHeight,
        hasSrcObject: !!video?.srcObject,
      });
      setError("Kamera henüz hazır değil. Birkaç saniye bekleyip tekrar deneyin.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Fotoğraf yakalanamadı. Lütfen tekrar deneyin.");
          return;
        }
        const file = new File([blob], "camera-photo.jpg", { type: "image/jpeg" });
        uploadSearch(file);
      },
      "image/jpeg",
      0.85
    );
  };

  const handleFileChange = (event) => {
    stopCamera();
    const file = event.target.files?.[0];
    if (file) uploadSearch(file);
    event.target.value = "";
  };

  useEffect(() => () => stopCamera(), [stopCamera]);

  return (
    <div className="visual-search-page">
      <div className="visual-search-inner">
        <h1 className="visual-search-title">Görsel ara</h1>
        <p className="visual-search-subtitle">
          Bilgisayarınızdan bir fotoğraf yükleyin veya kameranızla çekin; size yakın ürünleri
          bulalım. Fotoğraf yalnızca arama için işlenir, kaydedilmez.
        </p>

        <div className="visual-search-actions">
          <div className="visual-search-upload">
            <label className="visual-search-file-label" htmlFor="visual-search-file">
              <span className="visual-search-file-icon">🖼️</span>
              <span className="visual-search-file-text">Fotoğraf seç</span>
              <span className="visual-search-file-hint">JPG, PNG veya WEBP</span>
            </label>
            <input
              id="visual-search-file"
              type="file"
              accept="image/*"
              className="visual-search-file-input"
              onChange={handleFileChange}
              disabled={loading || cameraStarting}
            />
          </div>

          <button
            type="button"
            className="visual-search-camera-btn"
            onClick={startCamera}
            disabled={loading || isCameraOpen || cameraStarting}
          >
            <span className="visual-search-camera-icon">📷</span>
            <span className="visual-search-camera-text">Kamera ile Ara</span>
            <span className="visual-search-camera-hint">Canlı görüntüden çek</span>
          </button>
        </div>

        {isCameraOpen && (
          <div className="visual-search-camera-panel">
            <p className="visual-search-preview-label">Canlı kamera</p>
            <div className="visual-search-video-wrap">
              <video
                ref={videoRef}
                className="visual-search-video"
                autoPlay
                playsInline
                muted
              />
            </div>
            <div className="visual-search-camera-controls">
              <button
                type="button"
                className="visual-search-capture-btn"
                onClick={captureAndSearch}
                disabled={loading}
              >
                Fotoğraf Çek ve Ara
              </button>
              <button
                type="button"
                className="visual-search-cancel-btn"
                onClick={stopCamera}
                disabled={loading}
              >
                İptal
              </button>
            </div>
          </div>
        )}

        <canvas ref={canvasRef} className="visual-search-canvas" aria-hidden="true" />

        {previewUrl && (
          <div className="visual-search-preview">
            <p className="visual-search-preview-label">Seçilen fotoğraf</p>
            <img src={previewUrl} alt="Seçilen görsel" className="visual-search-preview-img" />
          </div>
        )}

        {error && <p className="visual-search-error">{error}</p>}

        {loading && (
          <div className="visual-search-loading">
            <div className="visual-search-spinner" />
            <p>Benzer ürünler aranıyor…</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <section className="visual-search-results">
            <h2 className="visual-search-section-title">Önerilen ürünler</h2>
            <div className="visual-search-grid">
              {results.map((item) => (
                <article
                  key={item.id}
                  className="visual-search-card"
                  onClick={() => navigate(`/product/${item.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") navigate(`/product/${item.id}`);
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <img
                    src={assetUrl(item.imageUrl)}
                    alt={item.name}
                    className="visual-search-card-img"
                    loading="lazy"
                  />
                  <div className="visual-search-card-body">
                    <h3 className="visual-search-card-name">{item.name}</h3>
                    <div className="visual-search-price-row">
                      <span className="visual-search-card-price">{formatTry(item.price)}</span>
                      {item.oldPrice != null && item.oldPrice > item.price && (
                        <span className="visual-search-old-price">{formatTry(item.oldPrice)}</span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {!loading && hasSearched && previewUrl && results.length === 0 && !error && (
          <p className="visual-search-empty">
            Bu görsele çok yakın ürün bulunamadı. Başka bir fotoğraf deneyin.
          </p>
        )}
      </div>
    </div>
  );
}

export default VisualSearch;

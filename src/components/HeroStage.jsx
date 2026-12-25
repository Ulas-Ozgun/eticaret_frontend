import { useNavigate } from "react-router-dom";
import "./HeroStage.css";

function HeroStage({ images = [] }) {
  const navigate = useNavigate();
  const cards = images.slice(0, 3);

  return (
    <section className="hero-stage">
      <div className="hero-copy">
        <p className="hero-kicker">ÖZGÜN SHOP</p>
        <h1>Sade seçim, net alışveriş.</h1>
        <p className="hero-lead">
          Günlük parçalar, kampanyalı ürünler ve görselle arama tek vitrinde.
        </p>
        <div className="hero-actions">
          <button
            type="button"
            onClick={() => document.querySelector(".product-list-container")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          >
            Koleksiyona bak
          </button>
          <button type="button" className="hero-ghost" onClick={() => navigate("/visual-search")}>
            Görselle ara
          </button>
        </div>
      </div>

      <div className="hero-scene" aria-hidden="true">
        <div className="hero-orbit" />
        <div className="hero-orbit hero-orbit-late" />
        {cards.map((image, index) => (
          <figure key={image} className={`hero-card hero-card-${index + 1}`}>
            <img src={image} alt="" />
          </figure>
        ))}
        {cards.length === 0 && <div className="hero-fallback" />}
      </div>
    </section>
  );
}

export default HeroStage;

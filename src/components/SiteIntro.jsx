import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import "./SiteIntro.css";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function clearIntroLock() {
  document.body.classList.remove("intro-lock", "intro-exit");
  document.body.classList.add("intro-done");
}

function SiteIntro() {
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? "done" : "play"));

  useLayoutEffect(() => {
    if (phase === "done") {
      clearIntroLock();
      return undefined;
    }

    document.body.classList.add("intro-lock");
    document.body.classList.remove("intro-done");
    document.body.classList.toggle("intro-exit", phase === "exit");

    const exitTimer = window.setTimeout(() => setPhase("exit"), 1700);
    const doneTimer = window.setTimeout(() => setPhase("done"), 2550);
    const failsafe = window.setTimeout(() => setPhase("done"), 4000);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.clearTimeout(failsafe);
    };
  }, [phase]);

  useLayoutEffect(() => {
    const failsafe = window.setTimeout(() => {
      setPhase("done");
      clearIntroLock();
    }, 4500);

    return () => {
      window.clearTimeout(failsafe);
      clearIntroLock();
    };
  }, []);

  if (phase === "done") return null;

  return createPortal(
    <div
      className={`site-intro ${phase === "exit" ? "is-exit" : ""}`}
      aria-hidden="true"
      onClick={() => setPhase("done")}
    >
      <div className="site-intro-panel site-intro-panel-top" />
      <div className="site-intro-panel site-intro-panel-bottom" />
      <div className="site-intro-stage">
        <div className="site-intro-orbit" />
        <div className="site-intro-orbit site-intro-orbit-late" />
        <p className="site-intro-kicker">koleksiyon</p>
        <h1 className="site-intro-mark">
          <span>ÖZGÜN</span>
          <span>SHOP</span>
        </h1>
        <div className="site-intro-line" />
      </div>
    </div>,
    document.body
  );
}

export default SiteIntro;

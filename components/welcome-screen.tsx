"use client";

import { useEffect, useRef, useState } from "react";

export function WelcomeScreen({ onEnter }: { onEnter: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enterButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    enterButton.current?.focus({ preventScroll: true });
    return () => { if (timeout.current) clearTimeout(timeout.current); };
  }, []);

  function enter() {
    if (leaving) return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reducedMotion) {
      onEnter();
      return;
    }
    setLeaving(true);
    timeout.current = setTimeout(onEnter, 300);
  }

  return (
    <main className={`welcome-screen${leaving ? " is-exiting" : ""}`} aria-labelledby="welcome-title">
      <section className="welcome-content">
        <img className="welcome-logo" src="/brand/defectlens-logo.svg" width="394" height="80" alt="DefectLens" fetchPriority="high" />
        <h1 id="welcome-title" className="welcome-slogan">See Beyond Defects.</h1>
        <button ref={enterButton} className="welcome-enter" type="button" autoFocus onClick={enter}>
          Entrer dans la plateforme
        </button>
        <p className="welcome-caption">DefectLens 1.0 · Inspection industrielle par IA</p>
      </section>
    </main>
  );
}

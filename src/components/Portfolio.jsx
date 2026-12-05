import React, { Component, Suspense, lazy, useCallback, useEffect, useState } from "react";
import { mockData as data } from "../data/mock";
import { MorphOverlay, RangerProvider, prefersReducedMotion } from "./Ranger";
import Hero from "./sections/Hero";
import Saga from "./sections/Saga";
import OffDuty from "./sections/OffDuty";
import Contact from "./sections/Contact";

// The scroll flythrough shares the three.js chunk with the suit-up helmet
const Flythrough3D = lazy(() => import("./Flythrough3D"));

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail && this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const shouldPlayIntro = () => !prefersReducedMotion();

const useScrollReveal = () => {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.dataset.visible = "true";
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
};

const Backdrop = ({ children, flat }) => (
  <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
    {flat && <div className="backdrop-grid absolute inset-0" />}
    <div
      className="absolute -top-40 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2"
      style={{ background: "radial-gradient(closest-side, rgb(var(--ranger) / 0.22), transparent)" }}
    />
    <div
      className="absolute -right-40 top-[40%] h-[28rem] w-[28rem]"
      style={{ background: "radial-gradient(closest-side, rgb(var(--c-blue) / 0.08), transparent)" }}
    />
    {children}
    <div className="backdrop-grain absolute inset-0" />
  </div>
);

const Portfolio = () => {
  const [intro, setIntro] = useState(shouldPlayIntro);
  const [fly, setFly] = useState(() => !prefersReducedMotion());
  useScrollReveal();

  const endIntro = useCallback(() => setIntro(false), []);
  const dropScene = useCallback(() => setFly(false), []);

  return (
    <RangerProvider>
      {intro && <MorphOverlay onDone={endIntro} />}
      <div className="relative isolate min-h-screen overflow-x-hidden">
        <Backdrop flat={!fly}>
          {fly && (
            <SceneBoundary onFail={dropScene}>
              <Suspense fallback={null}>
                <Flythrough3D ready={!intro} onFail={dropScene} />
              </Suspense>
            </SceneBoundary>
          )}
        </Backdrop>
        <main>
          <Hero data={data} />
          <Saga data={data} />
          <OffDuty data={data} />
          <Contact data={data} />
        </main>
      </div>
    </RangerProvider>
  );
};

export default Portfolio;

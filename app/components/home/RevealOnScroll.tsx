"use client";

import { useEffect } from "react";

// Las clases se ponen desde el cliente: sin JavaScript, las secciones se ven.
// `selector` elige qué secciones de la página se revelan.
export default function RevealOnScroll({ selector }: { selector: string }) {
  // Con cacheComponents la página puede quedar oculta y el efecto repetirse.
  useEffect(() => {
    const sections = document.querySelectorAll(selector);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 },
    );
    sections.forEach((section) => {
      section.classList.add("reveal");
      observer.observe(section);
    });
    return () => observer.disconnect();
  }, [selector]);

  return null;
}

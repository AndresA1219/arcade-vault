"use client";

import { useEffect } from "react";

// Las clases se ponen desde el cliente: sin JavaScript, las secciones se ven.
export default function RevealOnScroll() {
  // Con cacheComponents la página puede quedar oculta y el efecto repetirse.
  useEffect(() => {
    const sections = document.querySelectorAll(
      ".home > section:not(.home-hero)",
    );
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
  }, []);

  return null;
}

(() => {
  "use strict";

  const hasIO = "IntersectionObserver" in window;

  const announce = (message) => {
    const region = document.getElementById("live-status");
    if (!region) return;
    region.textContent = "";
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  };

  // Zero scroll listeners: observe a 1px sentinel right above the sticky header
  const initHeaderScroll = () => {
    const header = document.getElementById("header");
    const sentinel = document.getElementById("header-sentinel");
    if (!header || !sentinel || !hasIO) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        header.classList.toggle("is-scrolled", !entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
  };

  const initMobileNav = () => {
    const menuToggle = document.getElementById("menu-toggle");
    const primaryNav = document.getElementById("primary-nav");
    const navClose = document.getElementById("nav-close");
    const navBackdrop = document.getElementById("nav-backdrop");
    const main = document.getElementById("main-content");
    const footer = document.querySelector(".site-footer");
    const brand = document.querySelector(".brand");

    if (!menuToggle || !primaryNav) return;

    const getFocusable = () =>
      Array.from(
        primaryNav.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );

    const setBackgroundInert = (inert) => {
      [main, footer, brand].forEach((el) => {
        if (el && "inert" in el) el.inert = inert;
      });
    };

    let hideTimer = null;

    const setOpen = (open, restoreFocus = false) => {
      if (open === primaryNav.classList.contains("is-open")) return;

      primaryNav.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      document.body.classList.toggle("is-nav-open", open);
      setBackgroundInert(open);

      if (navBackdrop) {
        if (hideTimer) clearTimeout(hideTimer);
        if (open) {
          navBackdrop.hidden = false;
          requestAnimationFrame(() => navBackdrop.classList.add("is-visible"));
        } else {
          navBackdrop.classList.remove("is-visible");
          hideTimer = setTimeout(() => {
            if (!primaryNav.classList.contains("is-open")) navBackdrop.hidden = true;
          }, 220);
        }
      }

      if (open) {
        requestAnimationFrame(() => {
          if (navClose) navClose.focus();
          else getFocusable()[0]?.focus();
        });
      } else if (restoreFocus) {
        menuToggle.focus();
      }
    };

    menuToggle.addEventListener("click", () => {
      setOpen(!primaryNav.classList.contains("is-open"));
    });

    if (navClose) {
      navClose.addEventListener("click", () => setOpen(false, true));
    }

    if (navBackdrop) {
      navBackdrop.addEventListener("click", () => setOpen(false, true));
    }

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false, false));
    });

    document.addEventListener("keydown", (e) => {
      if (!primaryNav.classList.contains("is-open")) return;

      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false, true);
        return;
      }

      if (e.key === "Tab") {
        const focusable = getFocusable();
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // Zero resize listeners: fires only when crossing the 768px breakpoint
    const desktopMQ = window.matchMedia("(min-width: 769px)");
    const onBreakpoint = (e) => {
      if (e.matches && primaryNav.classList.contains("is-open")) {
        setOpen(false, false);
      }
    };
    if (desktopMQ.addEventListener) desktopMQ.addEventListener("change", onBreakpoint);
    else desktopMQ.addListener(onBreakpoint);
  };

  // Zero scroll listeners: observe sections and footer
  const initActiveSection = () => {
    if (!hasIO) return;

    const sections = Array.from(document.querySelectorAll("main section[id]"));
    const links = Array.from(document.querySelectorAll(".primary-nav .nav-link"));
    if (!sections.length || !links.length) return;

    const map = new Map();
    links.forEach((link) => {
      const href = link.getAttribute("href");
      if (href && href.startsWith("#")) map.set(href.slice(1), link);
    });

    const setActive = (id) => {
      links.forEach((link) => {
        const isCurrent = link === map.get(id);
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: 0 },
    );
    sections.forEach((sec) => observer.observe(sec));

    const footer = document.querySelector(".site-footer");
    const lastId = sections[sections.length - 1].id;
    if (footer) {
      const footerObserver = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActive(lastId);
        },
        { threshold: 0.1 },
      );
      footerObserver.observe(footer);
    }
  };

  const initCopyEmail = () => {
    const buttons = document.querySelectorAll("[data-copy-email]");
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      const label = btn.querySelector(".copy-text");
      const defaultLabel = btn.getAttribute("data-default-label") || "Copiar email";
      const isUpper = defaultLabel === defaultLabel.toUpperCase();
      let timer = null;

      btn.addEventListener("click", async () => {
        const email = btn.getAttribute("data-copy-email");
        if (!email) return;

        try {
          if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
          await navigator.clipboard.writeText(email);
          btn.classList.add("is-copied");
          if (label) label.textContent = isUpper ? "COPIADO" : "Copiado";
          announce("Correo copiado al portapapeles");

          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            btn.classList.remove("is-copied");
            if (label) label.textContent = defaultLabel;
          }, 2000);
        } catch {
          if (label) label.textContent = isUpper ? "MANUAL" : "Copia manualmente";
          announce(`No se pudo copiar automáticamente. Correo: ${email}`);

          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            if (label) label.textContent = defaultLabel;
          }, 2600);
        }
      });
    });
  };

  const initYear = () => {
    const el = document.getElementById("current-year");
    if (el) el.textContent = String(new Date().getFullYear());
  };

  const init = () => {
    initHeaderScroll();
    initMobileNav();
    initActiveSection();
    initCopyEmail();
    initYear();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

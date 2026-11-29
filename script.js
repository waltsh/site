(() => {
  "use strict";

  const initHeaderScroll = () => {
    const header = document.getElementById("header");
    if (!header) return;

    let ticking = false;
    const update = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 16);
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true },
    );
    update();
  };

  const initMobileNav = () => {
    const menuToggle = document.getElementById("menu-toggle");
    const primaryNav = document.getElementById("primary-nav");
    const navClose = document.getElementById("nav-close");
    const navBackdrop = document.getElementById("nav-backdrop");

    if (!menuToggle || !primaryNav) return;

    const setOpen = (open) => {
      primaryNav.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      document.body.style.overflow = open ? "hidden" : "";

      if (navBackdrop) {
        if (open) {
          navBackdrop.hidden = false;
          requestAnimationFrame(() => navBackdrop.classList.add("is-visible"));
        } else {
          navBackdrop.classList.remove("is-visible");
          setTimeout(() => {
            if (!primaryNav.classList.contains("is-open")) navBackdrop.hidden = true;
          }, 240);
        }
      }
    };

    menuToggle.addEventListener("click", () => {
      setOpen(!primaryNav.classList.contains("is-open"));
    });

    if (navClose) {
      navClose.addEventListener("click", () => {
        setOpen(false);
        menuToggle.focus();
      });
    }

    if (navBackdrop) {
      navBackdrop.addEventListener("click", () => setOpen(false));
    }

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && primaryNav.classList.contains("is-open")) {
        setOpen(false);
        menuToggle.focus();
      }
    });

    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth > 768 && primaryNav.classList.contains("is-open")) {
          setOpen(false);
        }
      },
      { passive: true },
    );
  };

  const initActiveSection = () => {
    const sections = document.querySelectorAll("main section[id]");
    const links = document.querySelectorAll(".primary-nav .nav-link");
    if (!sections.length || !links.length) return;

    const map = new Map();
    links.forEach((link) => {
      const href = link.getAttribute("href");
      if (href && href.startsWith("#")) map.set(href.slice(1), link);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((l) => l.classList.remove("is-active"));
          const active = map.get(entry.target.id);
          if (active) active.classList.add("is-active");
        });
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0 },
    );

    sections.forEach((sec) => observer.observe(sec));
  };

  const initCopyEmail = () => {
    const btn = document.getElementById("copy-email-btn");
    if (!btn) return;

    const label = btn.querySelector(".copy-text");
    let timer = null;

    btn.addEventListener("click", async () => {
      const email = btn.getAttribute("data-email");
      if (!email) return;

      try {
        await navigator.clipboard.writeText(email);
        btn.classList.add("is-copied");
        if (label) label.textContent = "Email copiado";
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          btn.classList.remove("is-copied");
          if (label) label.textContent = "Copiar email";
        }, 2000);
      } catch {
        window.location.href = `mailto:${email}`;
      }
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

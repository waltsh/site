(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const initTheme = () => {
    const themeToggle = document.getElementById("theme-toggle");
    const body = document.body;
    const themeIcon = themeToggle ? themeToggle.querySelector("i") : null;

    const applyTheme = (theme) => {
      if (theme === "dark") {
        body.classList.add("dark-mode");
        if (themeIcon) themeIcon.className = "fas fa-sun";
      } else {
        body.classList.remove("dark-mode");
        if (themeIcon) themeIcon.className = "fas fa-moon";
      }
    };

    const savedTheme = localStorage.getItem("walter_theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initialTheme = savedTheme ? savedTheme : (systemPrefersDark ? "dark" : "dark");
    applyTheme(initialTheme);

    if (themeToggle) {
      themeToggle.addEventListener("click", () => {
        const isDark = body.classList.contains("dark-mode");
        const nextTheme = isDark ? "light" : "dark";
        applyTheme(nextTheme);
        localStorage.setItem("walter_theme", nextTheme);
      });
    }
  };

  const initScrollProgress = () => {
    const navbar = document.getElementById("navbar");
    const scrollIndicator = document.getElementById("scroll-indicator");
    let isTicking = false;

    const onScroll = () => {
      if (!isTicking) {
        requestAnimationFrame(() => {
          const scrollTop = window.scrollY;
          const docHeight = document.documentElement.scrollHeight - window.innerHeight;
          
          if (scrollIndicator && docHeight > 0) {
            const progress = (scrollTop / docHeight) * 100;
            scrollIndicator.style.width = `${progress}%`;
          }

          if (navbar) {
            if (scrollTop > 30) {
              if (!navbar.classList.contains("scrolled")) navbar.classList.add("scrolled");
            } else {
              if (navbar.classList.contains("scrolled")) navbar.classList.remove("scrolled");
            }
          }

          isTicking = false;
        });
        isTicking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
  };

  const initReveals = () => {
    const reveals = document.querySelectorAll(".reveal");
    if (!reveals.length) return;

    if (prefersReducedMotion) {
      reveals.forEach((el) => el.classList.add("active"));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("active");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -30px 0px", threshold: 0.1 }
    );

    reveals.forEach((el) => revealObserver.observe(el));
  };

  const initCounters = () => {
    const statNumbers = document.querySelectorAll(".stat-number[data-target]");
    if (!statNumbers.length) return;

    const statObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            const target = parseInt(el.getAttribute("data-target"), 10);
            const isPercent = el.textContent.includes("%");

            if (prefersReducedMotion) {
              el.textContent = isPercent ? `${target}%` : `${target}`;
              observer.unobserve(el);
              return;
            }

            let start = 0;
            const duration = 1000;
            const startTime = performance.now();

            const updateCounter = (currentTime) => {
              const elapsed = currentTime - startTime;
              const progress = Math.min(elapsed / duration, 1);
              const easeOut = 1 - Math.pow(1 - progress, 3);
              const current = Math.round(start + (target - start) * easeOut);

              el.textContent = isPercent ? `${current}%` : `${current}`;

              if (progress < 1) {
                requestAnimationFrame(updateCounter);
              } else {
                el.textContent = isPercent ? `${target}%` : `${target}`;
              }
            };

            requestAnimationFrame(updateCounter);
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.4 }
    );

    statNumbers.forEach((stat) => statObserver.observe(stat));
  };

  const initTilt = () => {
    if (prefersReducedMotion || window.matchMedia("(pointer: coarse)").matches) return;

    const tiltElements = document.querySelectorAll("[data-tilt]");
    tiltElements.forEach((card) => {
      let isTicking = false;

      card.addEventListener("mousemove", (e) => {
        if (!isTicking) {
          requestAnimationFrame(() => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -5;
            const rotateY = ((x - centerX) / centerX) * 5;

            card.style.transform = `perspective(800px) rotateX(${rotateX.toFixed(1)}deg) rotateY(${rotateY.toFixed(1)}deg)`;
            isTicking = false;
          });
          isTicking = true;
        }
      }, { passive: true });

      card.addEventListener("mouseleave", () => {
        card.style.transform = "perspective(800px) rotateX(0deg) rotateY(0deg)";
      });
    });
  };

  const initAmbientCanvas = () => {
    const canvas = document.getElementById("ambient-canvas");
    if (!canvas || prefersReducedMotion) {
      if (canvas) canvas.style.display = "none";
      return;
    }

    const ctx = canvas.getContext("2d", { alpha: true });
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile ? 14 : 28;

    let isVisible = true;
    let isDocumentActive = !document.hidden;
    let animationFrameId = null;
    let mouse = { x: null, y: null, radius: 110 };

    class Particle {
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.size = Math.random() * 1.5 + 0.8;
        this.speedX = (Math.random() - 0.5) * 0.35;
        this.speedY = (Math.random() - 0.5) * 0.35;
        this.alpha = Math.random() * 0.4 + 0.2;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.x > width) this.x = 0;
        else if (this.x < 0) this.x = width;
        if (this.y > height) this.y = 0;
        else if (this.y < 0) this.y = height;

        if (mouse.x !== null) {
          const dx = mouse.x - this.x;
          const dy = mouse.y - this.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            const force = (mouse.radius - dist) / mouse.radius;
            this.x -= (dx / dist) * force * 2;
            this.y -= (dy / dist) * force * 2;
          }
        }
      }

      draw(isDark) {
        ctx.fillStyle = isDark
          ? `rgba(56, 189, 248, ${this.alpha})`
          : `rgba(2, 132, 199, ${this.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, 6.28318);
        ctx.fill();
      }
    }

    let particles = [];
    const createParticles = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
      }
    };
    createParticles();

    const render = () => {
      if (!isDocumentActive || !isVisible) {
        animationFrameId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const isDark = document.body.classList.contains("dark-mode");
      const maxDistance = 90;

      for (let a = 0; a < particles.length; a++) {
        for (let b = a + 1; b < particles.length; b++) {
          const dx = particles[a].x - particles[b].x;
          const dy = particles[a].y - particles[b].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const opacity = (1 - dist / maxDistance) * (isDark ? 0.12 : 0.06);
            ctx.strokeStyle = isDark
              ? `rgba(129, 140, 248, ${opacity})`
              : `rgba(99, 102, 241, ${opacity})`;
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(particles[a].x, particles[a].y);
            ctx.lineTo(particles[b].x, particles[b].y);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < particles.length; i++) {
        particles[i].update();
        particles[i].draw(isDark);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (!animationFrameId && isDocumentActive && isVisible) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const stopLoop = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    document.addEventListener("visibilitychange", () => {
      isDocumentActive = !document.hidden;
      if (isDocumentActive) startLoop();
      else stopLoop();
    });

    const canvasObserver = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) startLoop();
      else stopLoop();
    }, { threshold: 0.05 });

    canvasObserver.observe(canvas);

    let resizeTimeout;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        createParticles();
      }, 150);
    }, { passive: true });

    if (!isMobile) {
      window.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      }, { passive: true });

      window.addEventListener("mouseleave", () => {
        mouse.x = null;
        mouse.y = null;
      });
    }

    startLoop();
  };

  const init = () => {
    initTheme();
    initScrollProgress();
    initReveals();
    initCounters();
    initTilt();
    initAmbientCanvas();

    const yearElement = document.getElementById("year");
    if (yearElement) yearElement.textContent = new Date().getFullYear();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

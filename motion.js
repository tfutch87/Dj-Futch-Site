// Scroll motion for the DJ Futch site. No libraries; works with the page's
// Content-Security-Policy because it only sets CSS variables and classes.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const canMove = "IntersectionObserver" in window && CSS.supports("translate", "0 1px");
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

  // Set before the page paints, so the hero does not flash before animating.
  if (canMove && !reduce.matches) root.classList.add("motion");
  reduce.addEventListener("change", () => root.classList.toggle("motion", canMove && !reduce.matches));

  document.addEventListener("DOMContentLoaded", () => {
    try {
      start();
    } catch (error) {
      root.classList.remove("motion"); // show everything, unanimated
      console.error(error);
    }
  });

  function start() {
    const nav = document.querySelector("nav");
    const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
    const sections = [...document.querySelectorAll("main section[id]")];
    const hero = document.querySelector(".hero");
    const h1 = document.querySelector("h1");
    const genres = document.querySelector(".genres");
    const aboutText = document.querySelector(".about p");
    const book = document.querySelector(".book");
    const listen = document.querySelector("#listen");

    // --- Name: one span per letter ---
    if (h1) {
      const text = h1.textContent;
      h1.setAttribute("aria-label", text);
      h1.textContent = "";
      [...text].forEach((letter, i) => {
        const span = document.createElement("span");
        span.className = "ch";
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--i", i);
        span.textContent = letter;
        h1.append(span);
      });
      h1.classList.add("split");
    }

    // --- Genre ticker: two extra copies so the line never runs out ---
    let firstClone = null;
    let firstItem = null;
    if (genres) {
      const items = [...genres.children];
      firstItem = items[0];
      for (let copy = 0; copy < 2; copy++) {
        items.forEach((item) => {
          const clone = item.cloneNode(true);
          clone.classList.add("clone");
          clone.setAttribute("aria-hidden", "true");
          genres.append(clone);
          firstClone ??= clone;
        });
      }
      genres.classList.add("ticker");
    }

    // --- About: one span per word ---
    let words = [];
    let litCount = 0;
    if (aboutText) {
      const parts = aboutText.textContent.split(/(\s+)/);
      aboutText.textContent = "";
      parts.forEach((part) => {
        if (!part.trim()) return aboutText.append(part);
        const span = document.createElement("span");
        span.className = "w";
        span.textContent = part;
        aboutText.append(span);
        words.push(span);
      });
    }

    // --- Fade-up as things enter the screen ---
    if (canMove) {
      const seen = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          seen.unobserve(entry.target);
        });
      }, { threshold: 0.15 });
      const reveal = (element, order = 0) => {
        element.classList.add("reveal");
        element.style.setProperty("--d", order);
        seen.observe(element);
      };
      document.querySelectorAll(".listen h2, #playlist, .more, .about h2, footer").forEach((el) => reveal(el));
      // listen.js swaps the playlist for one frame per video; reveal those too.
      if (listen) {
        new MutationObserver((changes) => {
          changes.forEach((change) => change.addedNodes.forEach((node) => {
            if (node.nodeType !== 1 || !node.classList.contains("videos")) return;
            [...node.children].forEach((frame, i) => reveal(frame, i % 2));
          }));
        }).observe(listen, { childList: true });
      }
    }

    // --- Everything tied to scroll position ---
    let queued = false;
    const update = () => {
      queued = false;
      const viewport = innerHeight;
      const scrollable = root.scrollHeight - viewport;
      nav.style.setProperty("--progress", scrollable > 0 ? clamp(scrollY / scrollable).toFixed(4) : 0);

      let current = null;
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= viewport * 0.45) current = section;
      });
      navLinks.forEach((link) => {
        if (current && link.hash === `#${current.id}`) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });

      if (!root.classList.contains("motion")) return;

      if (hero) {
        const box = hero.getBoundingClientRect();
        hero.style.setProperty("--hero", clamp(-box.top / box.height).toFixed(4));
      }
      if (genres && firstClone) {
        const loop = firstClone.offsetLeft - firstItem.offsetLeft;
        if (loop > 0) genres.style.setProperty("--tx", `${-((scrollY * 0.35) % loop).toFixed(1)}px`);
      }
      if (aboutText && words.length) {
        const box = aboutText.getBoundingClientRect();
        const progress = clamp((viewport * 0.8 - box.top) / (box.height + viewport * 0.3));
        const target = Math.round(progress * words.length);
        for (let i = Math.min(target, litCount); i < Math.max(target, litCount); i++) {
          words[i].classList.toggle("lit", i < target);
        }
        litCount = target;
      }
      if (book) {
        const box = book.getBoundingClientRect();
        book.style.setProperty("--b", clamp((viewport - box.top) / (viewport * 0.55)).toFixed(3));
      }
    };
    const request = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    update();
  }
})();

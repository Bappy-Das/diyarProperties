(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Inject bidirectional scroll-reveal CSS once
  if (!document.getElementById("scroll-reveal-styles")) {
    var style = document.createElement("style");
    style.id = "scroll-reveal-styles";
    style.textContent =
      "html.sr-ready .scroll-reveal {" +
      "  opacity: 0;" +
      "  transform: translate3d(0, 30px, 0) scale(0.985);" +
      "  transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1), transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);" +
      "  will-change: opacity, transform;" +
      "}" +
      "html.sr-ready .scroll-reveal.sr-from-top {" +
      "  transform: translate3d(0, -26px, 0) scale(0.985);" +
      "}" +
      "html.sr-ready .scroll-reveal.sr-visible {" +
      "  opacity: 1;" +
      "  transform: translate3d(0, 0, 0) scale(1);" +
      "}" +
      "#sr-progress-bar {" +
      "  position: fixed;" +
      "  top: 0;" +
      "  left: 0;" +
      "  height: 3px;" +
      "  width: 0%;" +
      "  background: linear-gradient(90deg, #C59B38, #EEC059);" +
      "  z-index: 60;" +
      "  pointer-events: none;" +
      "  transition: width 0.08s linear;" +
      "}" +
      "@media (prefers-reduced-motion: reduce) {" +
      "  html.sr-ready .scroll-reveal," +
      "  html.sr-ready .scroll-reveal.sr-from-top," +
      "  html.sr-ready .scroll-reveal.sr-visible {" +
      "    opacity: 1 !important;" +
      "    transform: none !important;" +
      "    transition: none !important;" +
      "  }" +
      "  #sr-progress-bar { display: none !important; }" +
      "}";
    document.head.appendChild(style);
  }

  document.documentElement.classList.add("sr-ready");

  // Top gold scroll progress indicator
  var progressBar = document.createElement("div");
  progressBar.id = "sr-progress-bar";
  progressBar.setAttribute("aria-hidden", "true");
  document.body.appendChild(progressBar);

  function updateProgress() {
    var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressBar.style.width = pct.toFixed(2) + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  // Collect elements to animate (never animating header, footer, hero slider, video banner, or bg-fixed wrappers)
  var candidates = [];

  function addTarget(el, delayMs) {
    if (!el || el.nodeType !== 1) return;
    if (el.hasAttribute("hidden")) return;
    if (el.classList.contains("scroll-reveal")) return;
    if (el.closest("header, footer, #hero-slider")) return;
    if (el.parentElement && el.parentElement.closest(".scroll-reveal")) return;
    if (el.classList.contains("bg-fixed") || el.classList.contains("md:bg-fixed")) return;
    if (el.querySelector && el.querySelector("#statement-video")) return;

    el.classList.add("scroll-reveal");
    if (delayMs > 0) {
      el.setAttribute("data-sr-delay", String(delayMs));
      el.style.transitionDelay = delayMs + "ms";
    }
    candidates.push(el);
  }

  function addStaggered(selector, stepMs, maxDelayMs) {
    var groups = new Map();
    document.querySelectorAll(selector).forEach(function (el) {
      var parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, 0);
      var idx = groups.get(parent);
      groups.set(parent, idx + 1);
      var delay = Math.min(idx * (stepMs || 70), maxDelayMs || 280);
      addTarget(el, delay);
    });
  }

  var sections = document.querySelectorAll("main > section");
  sections.forEach(function (section, sIdx) {
    // Skip hero banner (first section) & video showcase so above-the-fold stays instant
    if (section.id === "hero-slider" || section.querySelector("#statement-video")) return;
    if (sIdx === 0) return;

    // Reveal section headings / intro blocks
    section.querySelectorAll("h2").forEach(function (h2) {
      var block = h2.closest(".text-center, .mb-gutter-lg, .mb-gutter-xl") || h2;
      if (block.tagName !== "SECTION" && !block.querySelector("article, .grid")) {
        addTarget(block, 0);
      }
    });

    // Our Story / 2-column feature splits
    section.querySelectorAll(":scope .lg\\:col-span-6").forEach(function (col, idx) {
      addTarget(col, idx * 90);
    });

    // Management team cards
    if (section.id === "management") {
      section.querySelectorAll("article").forEach(function (card, idx) {
        addTarget(card, (idx % 3) * 80);
      });
      return;
    }

    // Parallax 4-column action widget bar
    if (section.classList.contains("md:bg-fixed") || section.classList.contains("bg-fixed")) {
      var actionBar = section.querySelector(".grid");
      if (actionBar) addTarget(actionBar, 100);
      return;
    }

    // Generic cards inside grids (properties, categories, locations, stats, values, milestones, contact cards)
    section.querySelectorAll(".grid > a, .grid > article, .grid > div").forEach(function (item) {
      // Skip wrapper columns that themselves contain a nested grid/article list
      if (item.classList.contains("lg:col-span-7") || item.classList.contains("lg:col-span-5")) {
        if (item.tagName === "DIV" && item.querySelectorAll(":scope > div").length >= 2) {
          item.querySelectorAll(":scope > div").forEach(function (inner, i) {
            addTarget(inner, i * 80);
          });
          return;
        }
      }
      addStaggeredEl(item);
    });

    // FAQ items
    section.querySelectorAll(".faq-item").forEach(function (item, idx) {
      addTarget(item, Math.min(idx * 65, 260));
    });

    // Testimonials slider card
    var testiBox = section.querySelector("#testi-track");
    if (testiBox && testiBox.parentElement) {
      addTarget(testiBox.parentElement, 80);
    }

    // Standalone CTA banner boxes
    var cta = section.querySelector(":scope > div.bg-light-primary");
    if (cta) addTarget(cta, 0);
  });

  function addStaggeredEl(el) {
    if (!el || !el.parentElement) return;
    var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) {
      return c.tagName === el.tagName || c.classList.contains("scroll-reveal");
    });
    var idx = siblings.indexOf(el);
    var delay = Math.min(Math.max(0, idx) * 65, 260);
    addTarget(el, delay);
  }

  // Bidirectional IntersectionObserver (replays when scrolling BOTH down and up)
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        if (entry.isIntersecting) {
          var savedDelay = el.getAttribute("data-sr-delay") || "0";
          el.style.transitionDelay = savedDelay + "ms";
          el.classList.add("sr-visible");
        } else {
          el.style.transitionDelay = "0ms";
          el.classList.remove("sr-visible");
          // Prepare direction for the NEXT time it enters:
          // Above viewport -> came past top, so reveal downward when scrolling UP
          // Below viewport -> below fold, so reveal upward when scrolling DOWN
          if (entry.boundingClientRect.top < 0) {
            el.classList.add("sr-from-top");
          } else {
            el.classList.remove("sr-from-top");
          }
        }
      });
    },
    {
      threshold: 0.08,
      rootMargin: "0px 0px -36px 0px",
    }
  );

  candidates.forEach(function (el) {
    observer.observe(el);
  });

  // Ensure category filter reveals newly shown cards cleanly
  document.querySelectorAll(".category-btn, #reset-category-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      window.requestAnimationFrame(function () {
        document.querySelectorAll(".property-card:not([hidden])").forEach(function (card, i) {
          card.style.transitionDelay = Math.min(i * 55, 220) + "ms";
          card.classList.add("sr-visible");
        });
      });
    });
  });
})();

const STORAGE_KEY = "zyltoai-lang";

function syncLanguagePreference() {
  if (document.body.dataset.langPage === "true") {
    const pageLang = (document.documentElement.lang || "en").toLowerCase();
    const normalized = pageLang.startsWith("zh")
      ? "zh"
      : pageLang.startsWith("ja")
        ? "ja"
        : pageLang.startsWith("ko")
          ? "ko"
          : "en";

    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Ignore restricted storage
    }
  }

  document.querySelectorAll(".lang-btn[data-lang]").forEach((link) => {
    link.addEventListener("click", () => {
      const targetLang = link.getAttribute("data-lang");
      if (!targetLang) return;
      try {
        localStorage.setItem(STORAGE_KEY, targetLang);
      } catch {
        // Ignore restricted storage
      }
    });
  });
}

function runIntroSweep() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    document.body.classList.remove("intro-active");
    document.body.classList.add("intro-settled");
    return;
  }

  window.setTimeout(() => {
    document.body.classList.add("intro-settled");
  }, 1050);
}

function bindPointerHighlights() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.querySelectorAll(".g-btn, .g-card").forEach((el) => {
    el.addEventListener("pointermove", (event) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      el.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });
}

function bindCopyButtons() {
  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    let timer = null;
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy-text") || "";
      const copiedLabel = btn.getAttribute("data-copied-label") || "Copied";
      const labelEl = btn.querySelector("span") || btn;
      const defaultLabel = btn.getAttribute("data-default-label") || labelEl.textContent;
      btn.setAttribute("data-default-label", defaultLabel);

      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }

      labelEl.textContent = copiedLabel;
      const announcer = document.getElementById("live-announcer");
      if (announcer) {
        announcer.textContent = "";
        window.requestAnimationFrame(() => {
          announcer.textContent = `${copiedLabel}: ${text}`;
        });
      }
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        labelEl.textContent = defaultLabel;
      }, 1800);
    });
  });
}

function bindDocsControls() {
  const toggleBtn = document.getElementById("toggle-all-docs");
  const accordions = Array.from(document.querySelectorAll(".doc-accordion"));
  if (!accordions.length) return;

  const updateToggleLabel = () => {
    if (!toggleBtn) return;
    const allOpen = accordions.every((d) => d.open);
    toggleBtn.textContent = allOpen ? "Collapse all" : "Expand all";
  };

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const allOpen = accordions.every((d) => d.open);
      accordions.forEach((d) => {
        d.open = !allOpen;
      });
      updateToggleLabel();
    });
    accordions.forEach((d) => d.addEventListener("toggle", updateToggleLabel));
    updateToggleLabel();
  }

  // Open target doc accordion when navigating via #doc-<slug>
  const openHashDoc = () => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const target = document.getElementById(hash);
    if (target && target.tagName === "DETAILS") {
      target.open = true;
      updateToggleLabel();
    }
  };

  window.addEventListener("hashchange", openHashDoc);
  openHashDoc();
}

function bindFaqAnimations() {
  const items = Array.from(document.querySelectorAll(".faq-item"));
  if (!items.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || typeof Element.prototype.animate !== "function") return;

  const DURATION = 220;
  const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

  items.forEach((details) => {
    const summary = details.querySelector("summary");
    const content = details.querySelector("p");
    if (!summary || !content) return;

    let anim = null;
    let isClosing = false;
    let isExpanding = false;

    const resetInline = () => {
      details.style.height = "";
      details.style.overflow = "";
    };

    summary.addEventListener("click", (event) => {
      event.preventDefault();
      details.style.overflow = "hidden";

      if (isClosing || !details.open) {
        // Open with brief pullout animation
        if (anim) anim.cancel();
        isClosing = false;
        isExpanding = true;

        const startHeight = details.offsetHeight;
        details.open = true;
        const endHeight = details.scrollHeight;

        content.animate(
          [
            { opacity: 0, transform: "translateY(-6px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: DURATION, easing: EASING, fill: "forwards" },
        );

        anim = details.animate(
          [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
          { duration: DURATION, easing: EASING },
        );

        anim.onfinish = () => {
          isExpanding = false;
          anim = null;
          resetInline();
        };
        anim.oncancel = () => {
          isExpanding = false;
        };
      } else if (isExpanding || details.open) {
        // Close with brief pull-in animation
        if (anim) anim.cancel();
        isExpanding = false;
        isClosing = true;

        const startHeight = details.offsetHeight;
        const style = window.getComputedStyle(details);
        const padTop = parseFloat(style.paddingTop) || 0;
        const padBottom = parseFloat(style.paddingBottom) || 0;
        const borderTop = parseFloat(style.borderTopWidth) || 0;
        const borderBottom = parseFloat(style.borderBottomWidth) || 0;
        const endHeight = Math.ceil(summary.offsetHeight + padTop + padBottom + borderTop + borderBottom);

        content.animate(
          [
            { opacity: 1, transform: "translateY(0)" },
            { opacity: 0, transform: "translateY(-6px)" },
          ],
          { duration: DURATION - 40, easing: EASING, fill: "forwards" },
        );

        anim = details.animate(
          [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
          { duration: DURATION, easing: EASING },
        );

        anim.onfinish = () => {
          details.open = false;
          isClosing = false;
          anim = null;
          resetInline();
        };
        anim.oncancel = () => {
          isClosing = false;
        };
      }
    });
  });
}

function applyCopyrightYear() {
  const year = Math.max(2026, new Date().getUTCFullYear());
  document.querySelectorAll(".footer-copy").forEach((el) => {
    el.textContent = el.textContent.replace(/©\s*\d{4}/, `© ${year}`);
  });
}

function scheduleNextUtcYearTick() {
  const now = new Date();
  const nextJan1Utc = Date.UTC(now.getUTCFullYear() + 1, 0, 1, 0, 0, 0, 0);
  const msUntil = nextJan1Utc - now.getTime();
  // Avoid 32-bit setTimeout overflow; schedule only when within 24 hours
  if (msUntil > 0 && msUntil <= 86_400_000) {
    window.setTimeout(() => {
      applyCopyrightYear();
      scheduleNextUtcYearTick();
    }, msUntil + 50);
  }
}

syncLanguagePreference();
bindPointerHighlights();
bindCopyButtons();
bindDocsControls();
bindFaqAnimations();
applyCopyrightYear();
scheduleNextUtcYearTick();
runIntroSweep();

const STORAGE_KEY = "zyltoai-lang";

function syncLanguagePreference() {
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

syncLanguagePreference();
bindPointerHighlights();
bindCopyButtons();
bindDocsControls();
runIntroSweep();

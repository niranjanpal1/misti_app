(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("misti-100p-theme") || "midnight";
  root.setAttribute("data-theme", saved);

  document.querySelectorAll("[data-theme-btn]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeBtn === saved);
    btn.addEventListener("click", () => {
      const t = btn.dataset.themeBtn;
      root.setAttribute("data-theme", t);
      localStorage.setItem("misti-100p-theme", t);
      document.querySelectorAll("[data-theme-btn]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  const search = document.getElementById("pageFilter");
  if (search) {
    search.addEventListener("input", () => {
      const q = search.value.trim().toLowerCase();
      document.querySelectorAll("[data-page-card]").forEach((el) => {
        el.style.display = !q || el.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    });
  }
})();

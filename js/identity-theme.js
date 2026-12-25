(function () {
  "use strict";
  const page = document.querySelector(".landing-page");
  const button = document.querySelector("[data-identity-theme]");
  if (!page || !button) return;
  let preference = null;
  try { preference = localStorage.getItem("prism-landing-appearance"); } catch (_) {}
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  function apply(theme) {
    page.dataset.prismTheme = theme;
    button.textContent = theme === "dark" ? "Light theme" : "Dark theme";
    button.setAttribute("aria-label", "Switch to " + (theme === "dark" ? "light" : "dark") + " theme");
  }
  apply(preference === "light" || preference === "dark" ? preference : system.matches ? "dark" : "light");
  button.addEventListener("click", function () {
    preference = page.dataset.prismTheme === "dark" ? "light" : "dark";
    apply(preference);
    try { localStorage.setItem("prism-landing-appearance", preference); } catch (_) {}
  });
  system.addEventListener("change", function (event) {
    if (preference !== "light" && preference !== "dark") apply(event.matches ? "dark" : "light");
  });
})();

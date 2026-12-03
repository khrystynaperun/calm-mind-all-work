(() => {
  const themeKey = "calm-mind-theme";
  const root = document.documentElement;

  const updateButtons = () => {
    const isDark = root.classList.contains("dark");
    const themeAction = root.lang === "en"
      ? `Switch to ${isDark ? "light" : "dark"} mode`
      : `Увімкнути ${isDark ? "світлу" : "темну"} тему`;

    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.setAttribute("aria-pressed", String(isDark));
      button.setAttribute("aria-label", themeAction);
      button.title = themeAction;
      const icon = button.querySelector("i");
      if (icon) {
        icon.className = `fa-solid ${isDark ? "fa-sun" : "fa-moon"}`;
      }
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    updateButtons();
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        root.classList.toggle("dark");
        const isDark = root.classList.contains("dark");

        try {
          localStorage.setItem(themeKey, isDark ? "dark" : "light");
        } catch (error) {
          console.error("Could not save the theme preference.", error);
        }

        updateButtons();
      });
    });
  });
})();

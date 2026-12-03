export const themeScript = `(() => {
  let mode;
  try { mode = localStorage.getItem("vlak-appearance"); } catch {}
  document.documentElement.dataset.theme =
    mode === "light" || mode === "dark" ? mode :
    matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
})()`;

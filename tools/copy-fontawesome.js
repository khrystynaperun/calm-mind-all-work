const fs = require("node:fs");
const path = require("node:path");

const packageRoot = path.resolve(
  __dirname,
  "..",
  "node_modules",
  "@fortawesome",
  "fontawesome-free"
);
const projectRoot = path.resolve(__dirname, "..");
const targetRoot = path.join(projectRoot, "assets", "fontawesome");
const iconStylesheet = fs.readFileSync(
  path.join(packageRoot, "css", "fontawesome.min.css"),
  "utf8"
);
const solidStylesheet = fs.readFileSync(
  path.join(packageRoot, "css", "solid.min.css"),
  "utf8"
);
const iconRules = Array.from(
  iconStylesheet.matchAll(/((?:\.fa-[a-z0-9-]+:before,?)+)\{[^}]*\}/g),
  (match) => ({
    rule: match[0],
    index: match.index,
    icons: Array.from(match[1].matchAll(/\.fa-([a-z0-9-]+):before/g), (item) => item[1])
  })
);
const firstIconRule = iconRules[0];
const lastIconRule = iconRules[iconRules.length - 1];
const usedIcons = new Set();

for (const page of ["index.html", path.join("en", "index.html")]) {
  const html = fs.readFileSync(path.join(projectRoot, page), "utf8");
  for (const [, classNames] of html.matchAll(/\bclass="([^"]*)"/g)) {
    for (const [, icon] of classNames.matchAll(/\bfa-([a-z0-9-]+)/g)) {
      if (icon !== "solid") {
        usedIcons.add(icon);
      }
    }
  }
}

const themeScript = fs.readFileSync(path.join(projectRoot, "scripts", "theme.js"), "utf8");
for (const [, icon] of themeScript.matchAll(/\bfa-(?!solid\b)([a-z0-9-]+)/g)) {
  usedIcons.add(icon);
}

const availableIcons = new Set(iconRules.flatMap(({ icons }) => icons));
for (const icon of usedIcons) {
  if (!availableIcons.has(icon)) {
    throw new Error(`Font Awesome icon mapping is missing: fa-${icon}`);
  }
}

const iconCss = [
  iconStylesheet.slice(0, firstIconRule.index),
  ...iconRules
    .filter(({ icons }) => icons.some((icon) => usedIcons.has(icon)))
    .map(({ rule }) => rule),
  iconStylesheet.slice(lastIconRule.index + lastIconRule.rule.length),
  solidStylesheet.replace("font-display:block", "font-display:swap")
].join("");
const iconCssPath = path.join(targetRoot, "css", "fontawesome-home.min.css");
fs.mkdirSync(path.dirname(iconCssPath), { recursive: true });
fs.writeFileSync(iconCssPath, iconCss);

for (const [source, target] of [
  ["webfonts/fa-solid-900.woff2", "webfonts/fa-solid-900.woff2"],
  ["LICENSE.txt", "LICENSE.txt"]
]) {
  const destination = path.join(targetRoot, target);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(packageRoot, source), destination);
}

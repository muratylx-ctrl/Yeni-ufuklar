"use strict";

// Windows bayrak emojilerini göstermediği için sade SVG bayraklar.
(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});

  const star = (cx, cy, r, fill) => {
    const points = [];
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? r : r * 0.4;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      points.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
    }
    return `<polygon points="${points.join(" ")}" fill="${fill}"/>`;
  };

  const stripes = () => Array.from({ length: 7 }, (_, i) =>
    `<rect y="${(i * 20) / 13 * 2}" width="30" height="${20 / 13}" fill="#b22234"/>`).join("");

  const shapes = {
    abd: `<rect width="30" height="20" fill="#fff"/>${stripes()}<rect width="13" height="${(20 / 13) * 7}" fill="#3c3b6e"/>` +
      [2.2, 6.5, 10.8].flatMap((x) => [2.2, 5.6, 9].map((y) => `<circle cx="${x}" cy="${y}" r=".75" fill="#fff"/>`)).join(""),
    brezilya: `<rect width="30" height="20" fill="#009b3a"/><polygon points="15,2.5 27.5,10 15,17.5 2.5,10" fill="#fedf00"/>` +
      `<circle cx="15" cy="10" r="4.4" fill="#002776"/><path d="M10.8 9.2a6.5 6.5 0 0 1 8.4 1.6" stroke="#fff" stroke-width=".8" fill="none"/>`,
    almanya: `<rect width="30" height="6.67" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#dd0000"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/>`,
    turkiye: `<rect width="30" height="20" fill="#e30a17"/><circle cx="10.5" cy="10" r="5" fill="#fff"/><circle cx="11.75" cy="10" r="4" fill="#e30a17"/>` +
      star(17.4, 10, 2.5, "#fff"),
    hindistan: `<rect width="30" height="6.67" fill="#ff9933"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#138808"/>` +
      `<circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width=".55"/><circle cx="15" cy="10" r=".55" fill="#000080"/>`,
    japonya: `<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>`
  };

  // Yalnızca bilinen ülke kimlikleri için sabit SVG döner; kayıttan gelen metin asla eklenmez.
  function flagSvg(countryId, className = "flag") {
    const shape = shapes[countryId];
    if (!shape) return `<span class="${className} flag-unknown" aria-hidden="true"></span>`;
    return `<svg class="${className}" viewBox="0 0 30 20" aria-hidden="true" focusable="false" preserveAspectRatio="none">${shape}</svg>`;
  }

  data.flagSvg = flagSvg;
})(globalThis);

import * as yaml from "js-yaml";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import path from "node:path";

const PREVIEW = !!process.env.PREVIEW;

export default function (eleventyConfig) {
  // Content in YAML data files and Markdown front matter
  eleventyConfig.addDataExtension("yaml,yml", (contents) => yaml.load(contents));

  // Static files copied as they are
  eleventyConfig.addPassthroughCopy({ "src/assets/fonts": "assets/fonts" });
  eleventyConfig.addPassthroughCopy({ "src/assets/icons": "assets/icons" });
  eleventyConfig.addPassthroughCopy({ "src/assets/img": "assets/img" });
  eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
  eleventyConfig.addPassthroughCopy({ "src/assets/css": "assets/css" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.addWatchTarget("src/assets/");
  eleventyConfig.ignores.add("src/admin/**");
  eleventyConfig.ignores.add("README.md");

  // Collections
  eleventyConfig.addCollection("puzzles", (api) =>
    api.getFilteredByGlob("src/puzzles/*.md").filter((p) => !p.data.hidden).sort((a, b) => (a.data.order || 99) - (b.data.order || 99))
  );
  eleventyConfig.addCollection("ages", (api) =>
    api.getFilteredByGlob("src/ages/*.md").sort((a, b) => (a.data.order || 99) - (b.data.order || 99))
  );

  // Filters
  eleventyConfig.addFilter("inr", (n) =>
    "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })
  );
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  // "4-plus" → "4+", "adults" stays as is
  eleventyConfig.addFilter("ageLabel", (a) => String(a || "").replace(/-plus$/, "+").replace("-", "–"));
  // "4-plus" includes every puzzle for 4 and up (so 6+ and 9+ too); "9-plus" only 9+. Other groups match exactly.
  const ageFits = (puzzleAge, pick) => {
    if (!/-plus$/.test(pick)) return puzzleAge === pick;
    return /-plus$/.test(puzzleAge) && parseInt(puzzleAge) >= parseInt(pick);
  };
  eleventyConfig.addFilter("byAge", (list, age) => (list || []).filter((p) => ageFits(p.data.age, age)));
  eleventyConfig.addFilter("byTheme", (list, theme) => (list || []).filter((p) => (p.data.themes || []).includes(theme)));
  eleventyConfig.addFilter("bySlug", (list, slug) => (list || []).find((p) => p.data.slug === slug));
  eleventyConfig.addFilter("except", (list, slug) => (list || []).filter((p) => p.data.slug !== slug));
  eleventyConfig.addFilter("related", (list, slug, age) => {
    const o = (list || []).filter((p) => p.data.slug !== slug);
    return [...o.filter((p) => p.data.age === age), ...o.filter((p) => p.data.age !== age)].slice(0, 3);
  });
  // Server-side price list used by the payment function, so prices can't be changed in the browser
  eleventyConfig.addFilter("priceList", (list, shipping) => {
    const products = {};
    for (const p of list || []) products[p.data.slug] = { title: p.data.title, sku: p.data.sku, price: p.data.price, status: p.data.status };
    return JSON.stringify({ products, shipping }, null, 2);
  });
  eleventyConfig.addFilter("find", (list, key, val) => (list || []).find((x) => x[key] === val));
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("md", (s) => (s ? mdLib.render(String(s)) : ""));
  eleventyConfig.addFilter("mdInline", (s) => (s ? mdLib.renderInline(String(s)) : ""));
  eleventyConfig.addFilter("absUrl", (u, base) => new URL(u, base).href);

  let mdLib;
  eleventyConfig.amendLibrary("md", (lib) => {
    lib.set({ typographer: true });
    mdLib = lib;
  });

  // Responsive images. Any <img> pointing at /assets/img/ (including images in Markdown)
  // is turned into WebP + JPEG in three sizes at build time.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    widths: [400, 800, 1400],
    formats: ["webp", "jpeg"],
    urlPath: "/assets/img/opt/",
    sharpJpegOptions: { quality: 78, progressive: true },
    sharpWebpOptions: { quality: 76 },
    htmlOptions: { imgAttributes: { loading: "lazy", decoding: "async", sizes: "100vw" } },
    filenameFormat: (id, src, width, format) => `${path.basename(src, path.extname(src))}-${id.slice(0, 8)}-${width}.${format}`,
  });
  // {% img "farm.jpg", "alt text", "sizes", "class", "eager" %}
  eleventyConfig.addShortcode("img", (src, alt = "", sizes = "100vw", cls = "", loading = "lazy") => {
    const a = [`src="/assets/img/${src}"`, `alt="${alt.replace(/"/g, "&quot;")}"`, `sizes="${sizes}"`, `loading="${loading}"`];
    if (cls) a.push(`class="${cls}"`);
    if (loading === "eager") a.push(`fetchpriority="high"`);
    return `<img ${a.join(" ")}>`;
  });

  eleventyConfig.addGlobalData("preview", PREVIEW);
  eleventyConfig.addGlobalData("buildTime", new Date().toISOString());

  // Preview build: turn root URLs into relative ones so the site works from any folder
  if (PREVIEW) {
    eleventyConfig.addTransform("relative-urls", function (content) {
      const out = this.page.outputPath || "";
      if (!out.endsWith(".html")) return content;
      const rel = path.relative("_preview", out);
      const depth = rel.split(path.sep).length - 1;
      const up = depth ? "../".repeat(depth) : "./";
      const fix = (u) => {
        let v = u.slice(1);
        if (v === "" || v.endsWith("/")) v += "index.html";
        return up + v;
      };
      return content
        .replace(/(href|src|action|content|data-href)="(\/(?!\/)[^"]*)"/g, (m, a, u) => (a === "content" && !u.startsWith("/assets") ? m : `${a}="${fix(u)}"`))
        .replace(/srcset="([^"]*)"/g, (m, s) => `srcset="${s.replace(/(^|,\s*)\/(?!\/)/g, `$1${up}`)}"`)
        .replace(/url\(\/assets/g, `url(${up}assets`)
        .replace(/data-root="\/"/, `data-root="${up}"`);
    });
  }

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["md", "njk", "html"],
  };
}

import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const moduleCache = new Map();

function loadTsModule(relPath) {
  const full = path.resolve(root, relPath);
  if (moduleCache.has(full)) return moduleCache.get(full);
  if (full.endsWith(".json")) {
    const data = JSON.parse(fs.readFileSync(full, "utf8"));
    const exp = { __esModule: true, default: data, ...data };
    moduleCache.set(full, exp);
    return exp;
  }
  const source = fs.readFileSync(full, "utf8").replace(/^import "server-only";$/m, "");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  moduleCache.set(full, mod.exports);
  const localRequire = (spec) => {
    if (!spec.startsWith(".")) return {};
    const base = path.resolve(path.dirname(full), spec);
    if (fs.existsSync(base) && fs.statSync(base).isFile()) return loadTsModule(path.relative(root, base));
    for (const ext of [".ts", ".tsx", ".json", "/index.ts"]) {
      if (fs.existsSync(base + ext)) return loadTsModule(path.relative(root, base + ext));
    }
    return {};
  };
  new Function("exports", "require", "module", "__filename", "__dirname", transpiled)(
    mod.exports,
    localRequire,
    mod,
    full,
    path.dirname(full),
  );
  moduleCache.set(full, mod.exports);
  return mod.exports;
}

const galleryAudit = JSON.parse(fs.readFileSync(path.join(root, "imports", "gallery-audit.json"), "utf8"));
const legacySlugs = new Set(JSON.parse(fs.readFileSync(path.join(root, "imports", "cost-unproven-legacy-20261028.json"), "utf8")).slugs);
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const assetHashes = new Map();
function galleryAsset(image) {
  const relative = image.split("?")[0];
  if (!relative.startsWith("/")) return null;
  const file = path.join(root, "public", relative.slice(1));
  if (!assetHashes.has(file)) assetHashes.set(file, fs.existsSync(file) ? hash(fs.readFileSync(file)) : null);
  return assetHashes.get(file);
}
function galleryFingerprint(product) {
  return hash(JSON.stringify({
    category: product.category,
    sourceProductId: product.sourceProductId,
    sourceColor: product.sourceColor,
    colors: product.colorNames || product.colors,
    images: (product.images || []).map((image) => [image, galleryAsset(image)]),
    sprite: product.gallerySprite,
    atlas: [product.galleryAtlasIndex, product.galleryAtlasCount, product.heelAtlasIndex],
  }));
}
function webpDimensions(bytes) {
  if (bytes.length < 30 || bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WEBP") return [];
  switch (bytes.toString("ascii", 12, 16)) {
    case "VP8X":
      return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
    case "VP8 ":
      return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
    case "VP8L": {
      const dimensions = bytes.readUInt32LE(21);
      return [(dimensions & 0x3fff) + 1, ((dimensions >>> 14) & 0x3fff) + 1];
    }
    default:
      return [];
  }
}

function verifyGallery(product) {
  const proof = galleryAudit.approved[product.slug];
  const insideRequired = product.category === "Bags";
  const views = insideRequired ? ["front", "back", "left", "right", "inside"] : ["front", "back", "left", "right"];
  if (!proof?.reviewedAt || !proof.reviewedBy || proof.fingerprint !== galleryFingerprint(product)) {
    return [`${product.slug}: gallery is new or changed, and requires independent visual approval`];
  }
  const legacyShoe = product.category === "Shoes" && legacySlugs.has(product.slug) &&
    !product.sourceProductId && /^https:\/\/ae01\.alicdn\.com\/kf\//.test(product.supplierImage || "") &&
    proof.reference === product.supplierImage && proof.sourceColor === product.colorNames?.[0] &&
    proof.heelHeightCm === (product.heelHeightCm ?? null);
  const matchedSku = Boolean(proof.sourceProductId && proof.sourceColor &&
    proof.sourceProductId === product.sourceProductId && proof.sourceColor === product.sourceColor);
  if (!legacyShoe && !matchedSku) {
    return [`${product.slug}: audited supplier and color must match the listed variant`];
  }
  if (insideRequired && (!/^https:\/\//.test(proof.interiorSource || "") || (proof.interiorVerified !== true && !(proof.interiorIllustrated === true && /^https:\/\//.test(proof.variantReference || "") && /gallery views are illustrations/i.test(product.description))))) {
    return [`${product.slug}: an authentic interior reference for the exact bag variant is required`];
  }
  if (product.gallerySprite || product.galleryAtlasIndex !== undefined || product.heelAtlasIndex !== undefined) {
    return [`${product.slug}: reviewed galleries must display individual images`];
  }
  const images = product.images || [];
  if (images.length !== views.length) return [`${product.slug}: expected ${views.join(", ")}`];
  const imageHashes = new Set();
  const validation = [];
  for (const [index, view] of views.entries()) {
    const image = images[index].split("?")[0];
    const expected = new RegExp(`^/products/${product.slug}/${view}(?:-[a-z0-9-]+)?\\.webp$`, "i");
    const bytesHash = galleryAsset(image);
    if (!expected.test(image) || !bytesHash || proof.assets?.[view] !== bytesHash || imageHashes.has(bytesHash)) {
      validation.push(`${product.slug}: ${view} must match the corresponding reviewed, distinct WebP`);
      continue;
    }
    const bytes = fs.readFileSync(path.join(root, "public", image.slice(1)));
    const [width, height] = webpDimensions(bytes);
    if (width !== 1600 || height !== 1600 || bytes.length < 2000) {
      validation.push(`${product.slug}: ${view} must be a valid 1600 × 1600 WebP`);
    }
    imageHashes.add(bytesHash);
  }
  return validation;
}

const { products } = loadTsModule("app/data.ts");
const bags = products.filter((product) => product.category === "Bags");
if (process.argv.includes("--catalog-baseline")) {
  fs.writeFileSync(1, JSON.stringify(Object.fromEntries(products.map((product) => [product.slug, galleryFingerprint(product)]).sort()), null, 2));
  process.exit(0);
}
const reviewedProducts = products.filter((product) => galleryAudit.approved[product.slug] ||
  galleryAudit.baseline[product.slug] !== galleryFingerprint(product));
const violations = reviewedProducts.flatMap(verifyGallery);
let verifiedCount = 0;

for (const bag of bags) {
  const images = (bag.images || []).map((img) => img.split("?")[0]);
  const hasEditorialInterior = images.some((img) => /^\/editorial\/bags\/products\/.+\/04\.webp$/i.test(img));
  const explicitInside = images.find((img) => /\/inside[^/]*\.webp$/i.test(img));
  const hasInterior = hasEditorialInterior || Boolean(explicitInside);

  if (!hasInterior) {
    violations.push(`${bag.slug}: missing inside view image (expected /products/${bag.slug}/inside.webp)`);
    continue;
  }

  const interiorImg = explicitInside || images.find((img) => /^\/editorial\/bags\/products\/.+\/04\.webp$/i.test(img));
  const fullPath = path.join(root, "public", interiorImg.replace(/^\//, ""));
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).size < 2000) {
    violations.push(`${bag.slug}: interior image file missing or invalid at ${interiorImg}`);
    continue;
  }

  verifiedCount++;
}

if (violations.length > 0) {
  console.error(`Product gallery audit failed (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`Gallery gate passed: ${reviewedProducts.length} reviewed galleries and ${products.length - reviewedProducts.length} unchanged baseline galleries. Interior files present for ${verifiedCount}/${bags.length} bags.`);

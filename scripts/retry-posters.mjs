import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const UA = "TrivPosterFetch/1.0 (personal local download of film posters)";
const OUT = path.resolve("posters");
const TARGET = 200;

const spares = new Set([
  "Rogue One",
  "Moana",
  "Hidden Figures",
  "Get Out",
  "Wonder Woman",
  "Coco",
  "Dunkirk",
  "It",
  "Logan",
  "The Shape of Water",
  "Black Panther",
  "Avengers: Infinity War",
  "A Star Is Born",
  "Bohemian Rhapsody",
  "Spider-Man: Into the Spider-Verse",
  "A Quiet Place",
  "Avengers: Endgame",
  "Joker",
  "Parasite",
  "Once Upon a Time in Hollywood",
  "1917",
  "Knives Out",
  "Ford v Ferrari",
  "Dune",
  "Spider-Man: No Way Home",
  "Encanto",
  "The Batman",
  "Everything Everywhere All at Once",
  "Top Gun: Maverick",
  "Oppenheimer",
  "Barbie",
  "Poor Things",
  "The Holdovers",
  "Dune: Part Two",
  "Wicked",
  "Inside Out 2",
  "Anora",
]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function slug(title) {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

async function getJson(url) {
  let lastError = "request failed";
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, "Api-User-Agent": UA, Accept: "application/json" },
    });
    if (res.status === 429 || res.status >= 500) {
      lastError = `HTTP ${res.status}`;
      await sleep(4000 * (attempt + 1));
      continue;
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  throw new Error(lastError);
}

function yearsIn(page) {
  const text = `${page.title} ${page.description ?? ""}`;
  return [...text.matchAll(/\b(?:19|20)\d{2}\b/g)].map((match) => Number(match[0]));
}

function acceptable(page, year) {
  const description = (page.description ?? "").toLowerCase();
  const title = page.title ?? "";
  if (title.toLowerCase().includes("disambiguation")) return false;
  if (!description.includes("film")) return false;
  if (/(soundtrack|album|novel|score|television|tv series|miniseries)/i.test(description)) return false;
  const image = page.original?.source || page.thumbnail?.source;
  if (!image || /\.svg(\?|$)/i.test(image)) return false;
  const years = yearsIn(page);
  if (years.length > 0 && !years.includes(year)) return false;
  return true;
}

async function lookupSearch(title, year) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", `${title} ${year} film`);
  url.searchParams.set("gsrlimit", "6");
  url.searchParams.set("gsrnamespace", "0");
  url.searchParams.set("prop", "pageimages|description");
  url.searchParams.set("piprop", "original|thumbnail");
  url.searchParams.set("pithumbsize", "1280");
  url.searchParams.set("pilicense", "any");
  url.searchParams.set("format", "json");
  const data = await getJson(url);
  const pages = Object.values(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  return pages.find((page) => acceptable(page, year)) ?? null;
}

async function lookupSummary(title, year) {
  const candidates = [`${title} (${year} film)`, `${title} (film)`, title];
  for (const candidate of candidates) {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(candidate.replaceAll(" ", "_"))}`;
    const data = await getJson(url);
    await sleep(400);
    if (!data || data.type === "disambiguation") continue;
    const page = {
      title: data.title,
      description: data.description ?? "",
      original: data.originalimage ? { source: data.originalimage.source, width: data.originalimage.width, height: data.originalimage.height } : null,
      thumbnail: data.thumbnail ? { source: data.thumbnail.source, width: data.thumbnail.width, height: data.thumbnail.height } : null,
    };
    if (acceptable(page, year)) return page;
  }
  return null;
}

function extensionFor(contentType, imageUrl) {
  if (contentType?.includes("png")) return "png";
  if (contentType?.includes("webp")) return "webp";
  if (contentType?.includes("jpeg") || contentType?.includes("jpg")) return "jpg";
  const match = imageUrl.split("?")[0].match(/\.([a-z0-9]+)$/i);
  const ext = match?.[1]?.toLowerCase();
  if (ext === "jpeg") return "jpg";
  if (ext && ["jpg", "png", "webp"].includes(ext)) return ext;
  return "jpg";
}

async function downloadImage(imageUrl) {
  let lastError = "download failed";
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(imageUrl, { headers: { "User-Agent": UA } });
    if (res.status === 429 || res.status >= 500) {
      lastError = `HTTP ${res.status}`;
      await sleep(3000 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) throw new Error(`not an image (${contentType})`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length < 8000) throw new Error(`image too small (${bytes.length} bytes)`);
    return { bytes, contentType };
  }
  throw new Error(lastError);
}

const manifest = JSON.parse(await readFile(path.join(OUT, "manifest.json"), "utf8"));
const recovered = [];
const stillFailed = [];

for (const item of manifest.failed) {
  const label = `${item.title} (${item.year})`;
  try {
    let page = null;
    try {
      page = await lookupSearch(item.title, item.year);
    } catch (error) {
      console.log(`search miss ${label}: ${error.message}`);
    }
    await sleep(1200);
    if (!page) page = await lookupSummary(item.title, item.year);
    if (!page) {
      stillFailed.push({ ...item, reason: "no matching Wikipedia film page" });
      console.log(`MISS ${label}`);
      continue;
    }
    const imageUrl = page.original?.source || page.thumbnail?.source;
    const { bytes, contentType } = await downloadImage(imageUrl);
    const ext = extensionFor(contentType, imageUrl);
    const file = `retry-${slug(item.title)}.${ext}`;
    await writeFile(path.join(OUT, file), bytes);
    recovered.push({
      file,
      title: item.title,
      year: item.year,
      wiki: page.title,
      bytes: bytes.length,
      width: page.original?.width ?? page.thumbnail?.width ?? null,
      height: page.original?.height ?? page.thumbnail?.height ?? null,
      source: imageUrl.split("?")[0],
    });
    console.log(`OK   ${label} -> ${page.title} (${bytes.length} bytes)`);
  } catch (error) {
    stillFailed.push({ ...item, reason: error instanceof Error ? error.message : String(error) });
    console.log(`FAIL ${label}: ${error instanceof Error ? error.message : error}`);
  }
  await sleep(1200);
}

const posters = [...manifest.posters, ...recovered];
const primary = posters.filter((poster) => !spares.has(poster.title));
const filler = posters.filter((poster) => spares.has(poster.title));
const chosen = [...primary, ...filler].slice(0, TARGET);
const chosenFiles = new Set(chosen.map((poster) => poster.file));

const staging = path.join(OUT, "_renumber");
await mkdir(staging, { recursive: true });
const finalPosters = [];
for (let index = 0; index < chosen.length; index++) {
  const poster = chosen[index];
  const ext = path.extname(poster.file) || ".jpg";
  const file = `${String(index + 1).padStart(3, "0")}-${slug(poster.title)}${ext}`;
  await rename(path.join(OUT, poster.file), path.join(staging, file));
  finalPosters.push({ ...poster, file });
}

const { readdir } = await import("node:fs/promises");
for (const name of await readdir(OUT)) {
  if (name === "_renumber" || name === "inbox") continue;
  await rm(path.join(OUT, name), { force: true });
}
for (const poster of finalPosters) {
  await rename(path.join(staging, poster.file), path.join(OUT, poster.file));
}
await rm(staging, { recursive: true, force: true });

await writeFile(
  path.join(OUT, "manifest.json"),
  JSON.stringify({ count: finalPosters.length, posters: finalPosters, failed: stillFailed }, null, 2),
);

console.log(`Kept ${finalPosters.length} posters (${primary.length} primary available, ${recovered.length} recovered, ${stillFailed.length} still failed)`);
if (!chosenFiles) process.exitCode = 1;
if (finalPosters.length < TARGET) process.exitCode = 1;

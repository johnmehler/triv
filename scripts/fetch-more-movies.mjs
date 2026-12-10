import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const UA = "TrivPosterFetch/1.0 (personal local download of film posters)";
const OUT = path.resolve("posters");

const extraMovies = [
  ["Metropolis", 1927],
  ["City Lights", 1931],
  ["Modern Times", 1936],
  ["Snow White and the Seven Dwarfs", 1937],
  ["Fantasia", 1940],
  ["The Maltese Falcon", 1941],
  ["Double Indemnity", 1944],
  ["The Third Man", 1949],
  ["All About Eve", 1950],
  ["Roman Holiday", 1953],
  ["Seven Samurai", 1954],
  ["On the Waterfront", 1954],
  ["Some Like It Hot", 1959],
  ["Breakfast at Tiffany's", 1961],
  ["To Kill a Mockingbird", 1962],
  ["Dr. Strangelove", 1964],
  ["Mary Poppins", 1964],
  ["The Sound of Music", 1965],
  ["The Graduate", 1967],
  ["Rosemary's Baby", 1968],
  ["Night of the Living Dead", 1968],
  ["Butch Cassidy and the Sundance Kid", 1969],
  ["Willy Wonka & the Chocolate Factory", 1971],
  ["The French Connection", 1971],
  ["The Sting", 1973],
  ["Blazing Saddles", 1974],
  ["Young Frankenstein", 1974],
  ["Monty Python and the Holy Grail", 1975],
  ["Network", 1976],
  ["Carrie", 1976],
  ["Saturday Night Fever", 1977],
  ["Grease", 1978],
  ["Halloween", 1978],
  ["The Blues Brothers", 1980],
  ["Airplane!", 1980],
  ["The Thing", 1982],
  ["Poltergeist", 1982],
  ["The Karate Kid", 1984],
  ["A Nightmare on Elm Street", 1984],
  ["The Goonies", 1985],
  ["Blue Velvet", 1986],
  ["Platoon", 1986],
  ["Labyrinth", 1986],
  ["RoboCop", 1987],
  ["Dirty Dancing", 1987],
  ["Beetlejuice", 1988],
  ["My Neighbor Totoro", 1988],
  ["Akira", 1988],
  ["Dead Poets Society", 1989],
  ["Indiana Jones and the Last Crusade", 1989],
  ["Edward Scissorhands", 1990],
  ["Total Recall", 1990],
  ["Point Break", 1991],
  ["A Few Good Men", 1992],
  ["The Nightmare Before Christmas", 1993],
  ["Dazed and Confused", 1993],
  ["Tombstone", 1993],
  ["Leon: The Professional", 1994],
  ["Dumb and Dumber", 1994],
  ["Casino", 1995],
  ["Trainspotting", 1996],
  ["Jerry Maguire", 1996],
  ["Princess Mononoke", 1997],
  ["The Fifth Element", 1997],
  ["Rushmore", 1998],
  ["Lock, Stock and Two Smoking Barrels", 1998],
  ["Office Space", 1999],
  ["Being John Malkovich", 1999],
  ["The Iron Giant", 1999],
  ["Requiem for a Dream", 2000],
  ["Snatch", 2000],
  ["Donnie Darko", 2001],
  ["Mulholland Drive", 2001],
  ["Ocean's Eleven", 2001],
  ["Amélie", 2001],
  ["Zoolander", 2001],
  ["City of God", 2002],
  ["28 Days Later", 2002],
  ["Kill Bill: Volume 1", 2003],
  ["Oldboy", 2003],
  ["School of Rock", 2003],
  ["Napoleon Dynamite", 2004],
  ["Anchorman: The Legend of Ron Burgundy", 2004],
  ["V for Vendetta", 2005],
  ["Children of Men", 2006],
  ["Hot Fuzz", 2007],
  ["Zodiac", 2007],
  ["Tropic Thunder", 2008],
  ["Scott Pilgrim vs. the World", 2010],
  ["Shutter Island", 2010],
  ["Blade Runner 2049", 2017],
  ["Lady Bird", 2017],
  ["Hereditary", 2018],
  ["Midsommar", 2019],
  ["Uncut Gems", 2019],
  ["Portrait of a Lady on Fire", 2019],
  ["Soul", 2020],
  ["The Banshees of Inisherin", 2022],
  ["Spider-Man: Across the Spider-Verse", 2023],
  ["Past Lives", 2023],
];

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
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, "Api-User-Agent": UA, Accept: "application/json" },
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(2500 * (attempt + 1));
        continue;
      }
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      lastError = error;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastError ?? new Error("request failed");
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
    await sleep(300);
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
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(imageUrl, { headers: { "User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) {
        await sleep(2500 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = res.headers.get("content-type") ?? "";
      if (!contentType.startsWith("image/")) throw new Error(`not an image (${contentType})`);
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length < 8000) throw new Error(`image too small (${bytes.length} bytes)`);
      return { bytes, contentType };
    } catch (error) {
      lastError = error;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastError ?? new Error("download failed");
}

await mkdir(OUT, { recursive: true });
const manifestPath = path.join(OUT, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const posters = [...(manifest.posters ?? [])];
const existingTitles = new Set(posters.map((p) => slug(p.title)));
const existingWiki = new Set(posters.map((p) => p.wiki).filter(Boolean));

// 1. Reconcile any retry-* files already in posters/
const failedBySlug = new Map((manifest.failed ?? []).map((f) => [slug(f.title), f]));
const dirFiles = await readdir(OUT);
let nextNum = posters.reduce((max, p) => {
  const m = p.file.match(/^(\d+)-/);
  return m ? Math.max(max, Number(m[1])) : max;
}, 0) + 1;

for (const file of dirFiles.sort()) {
  if (!file.startsWith("retry-")) continue;
  const stem = file.replace(/^retry-/, "").replace(/\.[^.]+$/, "");
  const info = failedBySlug.get(stem);
  if (!info || existingTitles.has(stem)) continue;
  const ext = path.extname(file).toLowerCase() || ".jpg";
  const newFile = `${String(nextNum).padStart(3, "0")}-${stem}${ext}`;
  await rename(path.join(OUT, file), path.join(OUT, newFile));
  posters.push({
    file: newFile,
    title: info.title,
    year: info.year,
    wiki: info.title,
  });
  existingTitles.add(stem);
  nextNum++;
  console.log(`RECONCILED ${newFile} (${info.title})`);
}

// 2. Fetch extraMovies
const added = [];
const failed = [];
for (const [title, year] of extraMovies) {
  const s = slug(title);
  if (existingTitles.has(s)) continue;
  const label = `${title} (${year})`;
  try {
    let page = await lookupSearch(title, year);
    await sleep(300);
    if (!page) page = await lookupSummary(title, year);
    if (!page) {
      failed.push({ title, year, reason: "no matching Wikipedia film page" });
      console.log(`MISS ${label}`);
      continue;
    }
    if (existingWiki.has(page.title)) {
      failed.push({ title, year, reason: `duplicate of ${page.title}` });
      console.log(`DUP  ${label} -> ${page.title}`);
      continue;
    }
    const imageUrl = page.thumbnail?.source || page.original?.source;
    const { bytes, contentType } = await downloadImage(imageUrl);
    const ext = extensionFor(contentType, imageUrl);
    const file = `${String(nextNum).padStart(3, "0")}-${s}.${ext}`;
    await writeFile(path.join(OUT, file), bytes);
    existingTitles.add(s);
    existingWiki.add(page.title);
    const entry = {
      file,
      title,
      year,
      wiki: page.title,
      bytes: bytes.length,
      width: page.thumbnail?.width ?? page.original?.width ?? null,
      height: page.thumbnail?.height ?? page.original?.height ?? null,
      source: imageUrl.split("?")[0],
    };
    posters.push(entry);
    added.push(entry);
    nextNum++;
    console.log(`OK   ${file} ${label} -> ${page.title} (${bytes.length} bytes)`);
  } catch (error) {
    failed.push({ title, year, reason: error instanceof Error ? error.message : String(error) });
    console.log(`FAIL ${label}: ${error instanceof Error ? error.message : error}`);
  }
  await sleep(300);
}

await writeFile(
  manifestPath,
  JSON.stringify({ count: posters.length, posters, failed }, null, 2),
);
console.log(`Total movies: ${posters.length} (+${added.length} new, ${failed.length} failed)`);

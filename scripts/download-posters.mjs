import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const UA = "TrivPosterFetch/1.0 (personal local download of film posters)";
const OUT = path.resolve("posters");
const TARGET = 200;

/** Well-known films. Search is disambiguated with the release year. */
const primary = [
  ["Citizen Kane", 1941],
  ["Casablanca", 1942],
  ["The Wizard of Oz", 1939],
  ["Gone with the Wind", 1939],
  ["It's a Wonderful Life", 1946],
  ["Singin' in the Rain", 1952],
  ["Sunset Boulevard", 1950],
  ["Rear Window", 1954],
  ["Vertigo", 1958],
  ["Psycho", 1960],
  ["North by Northwest", 1959],
  ["12 Angry Men", 1957],
  ["Ben-Hur", 1959],
  ["Lawrence of Arabia", 1962],
  ["The Good, the Bad and the Ugly", 1966],
  ["2001: A Space Odyssey", 1968],
  ["The Godfather", 1972],
  ["The Godfather Part II", 1974],
  ["The Exorcist", 1973],
  ["Chinatown", 1974],
  ["One Flew Over the Cuckoo's Nest", 1975],
  ["Jaws", 1975],
  ["Taxi Driver", 1976],
  ["Rocky", 1976],
  ["Star Wars", 1977],
  ["Annie Hall", 1977],
  ["Close Encounters of the Third Kind", 1977],
  ["A Clockwork Orange", 1971],
  ["Apocalypse Now", 1979],
  ["Alien", 1979],
  ["The Empire Strikes Back", 1980],
  ["The Shining", 1980],
  ["Raging Bull", 1980],
  ["Raiders of the Lost Ark", 1981],
  ["E.T. the Extra-Terrestrial", 1982],
  ["Blade Runner", 1982],
  ["Scarface", 1983],
  ["Return of the Jedi", 1983],
  ["The Terminator", 1984],
  ["Amadeus", 1984],
  ["Ghostbusters", 1984],
  ["Back to the Future", 1985],
  ["The Breakfast Club", 1985],
  ["Aliens", 1986],
  ["Ferris Bueller's Day Off", 1986],
  ["Stand by Me", 1986],
  ["Top Gun", 1986],
  ["Full Metal Jacket", 1987],
  ["The Princess Bride", 1987],
  ["Die Hard", 1988],
  ["Who Framed Roger Rabbit", 1988],
  ["Do the Right Thing", 1989],
  ["When Harry Met Sally...", 1989],
  ["Batman", 1989],
  ["Goodfellas", 1990],
  ["Home Alone", 1990],
  ["The Silence of the Lambs", 1991],
  ["Terminator 2: Judgment Day", 1991],
  ["Beauty and the Beast", 1991],
  ["Thelma & Louise", 1991],
  ["Unforgiven", 1992],
  ["Aladdin", 1992],
  ["Reservoir Dogs", 1992],
  ["Jurassic Park", 1993],
  ["Schindler's List", 1993],
  ["Groundhog Day", 1993],
  ["The Lion King", 1994],
  ["Pulp Fiction", 1994],
  ["Forrest Gump", 1994],
  ["The Shawshank Redemption", 1994],
  ["Speed", 1994],
  ["Toy Story", 1995],
  ["Seven", 1995],
  ["Heat", 1995],
  ["Braveheart", 1995],
  ["The Usual Suspects", 1995],
  ["Clueless", 1995],
  ["Apollo 13", 1995],
  ["Fargo", 1996],
  ["Scream", 1996],
  ["Independence Day", 1996],
  ["Titanic", 1997],
  ["Good Will Hunting", 1997],
  ["Men in Black", 1997],
  ["L.A. Confidential", 1997],
  ["Saving Private Ryan", 1998],
  ["The Big Lebowski", 1998],
  ["The Truman Show", 1998],
  ["The Matrix", 1999],
  ["Fight Club", 1999],
  ["American Beauty", 1999],
  ["The Sixth Sense", 1999],
  ["Toy Story 2", 1999],
  ["The Green Mile", 1999],
  ["American Psycho", 2000],
  ["Gladiator", 2000],
  ["Memento", 2000],
  ["Crouching Tiger, Hidden Dragon", 2000],
  ["Cast Away", 2000],
  ["X-Men", 2000],
  ["Almost Famous", 2000],
  ["Shrek", 2001],
  ["Harry Potter and the Philosopher's Stone", 2001],
  ["The Lord of the Rings: The Fellowship of the Ring", 2001],
  ["Monsters, Inc.", 2001],
  ["A Beautiful Mind", 2001],
  ["Spirited Away", 2001],
  ["Legally Blonde", 2001],
  ["The Royal Tenenbaums", 2001],
  ["The Lord of the Rings: The Two Towers", 2002],
  ["Spider-Man", 2002],
  ["Catch Me If You Can", 2002],
  ["Chicago", 2002],
  ["Finding Nemo", 2003],
  ["The Lord of the Rings: The Return of the King", 2003],
  ["Pirates of the Caribbean: The Curse of the Black Pearl", 2003],
  ["Lost in Translation", 2003],
  ["Elf", 2003],
  ["Love Actually", 2003],
  ["Mean Girls", 2004],
  ["Spider-Man 2", 2004],
  ["The Incredibles", 2004],
  ["Eternal Sunshine of the Spotless Mind", 2004],
  ["Million Dollar Baby", 2004],
  ["The Notebook", 2004],
  ["Shaun of the Dead", 2004],
  ["Batman Begins", 2005],
  ["Brokeback Mountain", 2005],
  ["Walk the Line", 2005],
  ["Harry Potter and the Goblet of Fire", 2005],
  ["Pride & Prejudice", 2005],
  ["King Kong", 2005],
  ["The Departed", 2006],
  ["Casino Royale", 2006],
  ["The Prestige", 2006],
  ["Pan's Labyrinth", 2006],
  ["The Pursuit of Happyness", 2006],
  ["Little Miss Sunshine", 2006],
  ["The Devil Wears Prada", 2006],
  ["Ratatouille", 2007],
  ["No Country for Old Men", 2007],
  ["There Will Be Blood", 2007],
  ["Juno", 2007],
  ["Superbad", 2007],
  ["Transformers", 2007],
  ["The Bourne Ultimatum", 2007],
  ["The Dark Knight", 2008],
  ["Iron Man", 2008],
  ["WALL-E", 2008],
  ["Slumdog Millionaire", 2008],
  ["Twilight", 2008],
  ["Gran Torino", 2008],
  ["Avatar", 2009],
  ["Up", 2009],
  ["The Hangover", 2009],
  ["District 9", 2009],
  ["Inglourious Basterds", 2009],
  ["The Blind Side", 2009],
  ["Star Trek", 2009],
  ["Inception", 2010],
  ["Toy Story 3", 2010],
  ["The Social Network", 2010],
  ["Black Swan", 2010],
  ["The King's Speech", 2010],
  ["How to Train Your Dragon", 2010],
  ["Harry Potter and the Deathly Hallows – Part 2", 2011],
  ["The Help", 2011],
  ["Bridesmaids", 2011],
  ["Drive", 2011],
  ["The Avengers", 2012],
  ["The Dark Knight Rises", 2012],
  ["Django Unchained", 2012],
  ["Life of Pi", 2012],
  ["Les Misérables", 2012],
  ["Skyfall", 2012],
  ["Frozen", 2013],
  ["Gravity", 2013],
  ["The Wolf of Wall Street", 2013],
  ["12 Years a Slave", 2013],
  ["Her", 2013],
  ["Guardians of the Galaxy", 2014],
  ["Interstellar", 2014],
  ["Whiplash", 2014],
  ["The Grand Budapest Hotel", 2014],
  ["Gone Girl", 2014],
  ["Birdman", 2014],
  ["Boyhood", 2014],
  ["John Wick", 2014],
  ["Mad Max: Fury Road", 2015],
  ["Inside Out", 2015],
  ["The Martian", 2015],
  ["Star Wars: The Force Awakens", 2015],
  ["The Revenant", 2015],
  ["Spotlight", 2015],
  ["The Big Short", 2015],
  ["Deadpool", 2016],
  ["La La Land", 2016],
  ["Arrival", 2016],
  ["Moonlight", 2016],
  ["Zootopia", 2016],
];

const spares = [
  ["Rogue One", 2016],
  ["Moana", 2016],
  ["Hidden Figures", 2016],
  ["Get Out", 2017],
  ["Wonder Woman", 2017],
  ["Coco", 2017],
  ["Dunkirk", 2017],
  ["It", 2017],
  ["Logan", 2017],
  ["The Shape of Water", 2017],
  ["Black Panther", 2018],
  ["Avengers: Infinity War", 2018],
  ["A Star Is Born", 2018],
  ["Bohemian Rhapsody", 2018],
  ["Spider-Man: Into the Spider-Verse", 2018],
  ["A Quiet Place", 2018],
  ["Avengers: Endgame", 2019],
  ["Joker", 2019],
  ["Parasite", 2019],
  ["Once Upon a Time in Hollywood", 2019],
  ["1917", 2019],
  ["Knives Out", 2019],
  ["Ford v Ferrari", 2019],
  ["Dune", 2021],
  ["Spider-Man: No Way Home", 2021],
  ["Encanto", 2021],
  ["The Batman", 2022],
  ["Everything Everywhere All at Once", 2022],
  ["Top Gun: Maverick", 2022],
  ["Oppenheimer", 2023],
  ["Barbie", 2023],
  ["Poor Things", 2023],
  ["The Holdovers", 2023],
  ["Dune: Part Two", 2024],
  ["Wicked", 2024],
  ["Inside Out 2", 2024],
  ["Anora", 2024],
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
        await sleep(1500 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      lastError = error;
      await sleep(1000 * (attempt + 1));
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
  const image = page.thumbnail?.source || page.original?.source;
  if (!image || /\.svg(\?|$)/i.test(image)) return false;
  const years = yearsIn(page);
  if (years.length > 0 && !years.includes(year)) return false;
  return true;
}

async function lookup(title, year) {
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
  const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  return pages.find((page) => acceptable(page, year)) ?? null;
}

function extensionFor(contentType, imageUrl) {
  if (contentType?.includes("png")) return "png";
  if (contentType?.includes("webp")) return "webp";
  if (contentType?.includes("gif")) return "gif";
  if (contentType?.includes("jpeg") || contentType?.includes("jpg")) return "jpg";
  const match = imageUrl.split("?")[0].match(/\.([a-z0-9]+)$/i);
  const ext = match?.[1]?.toLowerCase();
  if (ext === "jpeg") return "jpg";
  if (ext && ["jpg", "png", "webp", "gif"].includes(ext)) return ext;
  return "jpg";
}

async function downloadImage(imageUrl) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(imageUrl, { headers: { "User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) {
        await sleep(1500 * (attempt + 1));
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
      await sleep(1000 * (attempt + 1));
    }
  }
  throw lastError ?? new Error("download failed");
}

if (primary.length !== TARGET) {
  console.error(`Expected ${TARGET} primary titles, found ${primary.length}`);
  process.exit(1);
}

await mkdir(OUT, { recursive: true });

const saved = [];
const failed = [];
const seenPages = new Set();

for (const [title, year] of [...primary, ...spares]) {
  if (saved.length >= TARGET) break;
  const label = `${title} (${year})`;
  try {
    const page = await lookup(title, year);
    await sleep(120);
    if (!page) {
      failed.push({ title, year, reason: "no matching Wikipedia film page" });
      console.log(`MISS ${label}`);
      continue;
    }
    if (seenPages.has(page.title)) {
      failed.push({ title, year, reason: `duplicate of ${page.title}` });
      console.log(`DUP  ${label} -> ${page.title}`);
      continue;
    }
    const imageUrl = page.thumbnail?.source || page.original?.source;
    const { bytes, contentType } = await downloadImage(imageUrl);
    const ext = extensionFor(contentType, imageUrl);
    const file = `${String(saved.length + 1).padStart(3, "0")}-${slug(title)}.${ext}`;
    await writeFile(path.join(OUT, file), bytes);
    seenPages.add(page.title);
    saved.push({
      file,
      title,
      year,
      wiki: page.title,
      bytes: bytes.length,
      width: page.thumbnail?.width ?? null,
      height: page.thumbnail?.height ?? null,
      source: imageUrl.split("?")[0],
    });
    console.log(`OK   ${String(saved.length).padStart(3, "0")} ${label} -> ${page.title} (${bytes.length} bytes)`);
  } catch (error) {
    failed.push({ title, year, reason: error instanceof Error ? error.message : String(error) });
    console.log(`FAIL ${label}: ${error instanceof Error ? error.message : error}`);
  }
}

await writeFile(path.join(OUT, "manifest.json"), JSON.stringify({ count: saved.length, posters: saved, failed }, null, 2));
console.log(`Saved ${saved.length} posters, ${failed.length} failures`);
if (saved.length < TARGET) process.exitCode = 1;

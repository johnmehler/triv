import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const UA = "TrivAlbumFetch/1.0 (personal local download of album covers)";
const OUT = path.resolve("albums");

/** [albumTitle, artist, year] */
const albums = [
  // 1950s–1960s
  ["Kind of Blue", "Miles Davis", 1959],
  ["A Love Supreme", "John Coltrane", 1965],
  ["Rubber Soul", "The Beatles", 1965],
  ["Highway 61 Revisited", "Bob Dylan", 1965],
  ["Pet Sounds", "The Beach Boys", 1966],
  ["Revolver", "The Beatles", 1966],
  ["Blonde on Blonde", "Bob Dylan", 1966],
  ["Sgt. Pepper's Lonely Hearts Club Band", "The Beatles", 1967],
  ["The Velvet Underground & Nico", "The Velvet Underground", 1967],
  ["Are You Experienced", "The Jimi Hendrix Experience", 1967],
  ["The Doors", "The Doors", 1967],
  ["Electric Ladyland", "The Jimi Hendrix Experience", 1968],
  ["Astral Weeks", "Van Morrison", 1968],
  ["Abbey Road", "The Beatles", 1969],
  ["Led Zeppelin", "Led Zeppelin", 1969],
  ["In the Court of the Crimson King", "King Crimson", 1969],

  // 1970s
  ["Bridge Over Troubled Water", "Simon & Garfunkel", 1970],
  ["Paranoid", "Black Sabbath", 1970],
  ["Blue", "Joni Mitchell", 1971],
  ["What's Going On", "Marvin Gaye", 1971],
  ["Led Zeppelin IV", "Led Zeppelin", 1971],
  ["Sticky Fingers", "The Rolling Stones", 1971],
  ["Tapestry", "Carole King", 1971],
  ["The Rise and Fall of Ziggy Stardust and the Spiders from Mars", "David Bowie", 1972],
  ["Exile on Main St.", "The Rolling Stones", 1972],
  ["Harvest", "Neil Young", 1972],
  ["The Dark Side of the Moon", "Pink Floyd", 1973],
  ["Innervisions", "Stevie Wonder", 1973],
  ["Aladdin Sane", "David Bowie", 1973],
  ["Wish You Were Here", "Pink Floyd", 1975],
  ["Born to Run", "Bruce Springsteen", 1975],
  ["Blood on the Tracks", "Bob Dylan", 1975],
  ["Horses", "Patti Smith", 1975],
  ["Songs in the Key of Life", "Stevie Wonder", 1976],
  ["Hotel California", "Eagles", 1976],
  ["Ramones", "Ramones", 1976],
  ["Rumours", "Fleetwood Mac", 1977],
  ["Never Mind the Bollocks, Here's the Sex Pistols", "Sex Pistols", 1977],
  ["Animals", "Pink Floyd", 1977],
  ["Marquee Moon", "Television", 1977],
  ["Saturday Night Fever", "Bee Gees", 1977],
  ["Unknown Pleasures", "Joy Division", 1979],
  ["London Calling", "The Clash", 1979],
  ["The Wall", "Pink Floyd", 1979],
  ["Off the Wall", "Michael Jackson", 1979],

  // 1980s
  ["Back in Black", "AC/DC", 1980],
  ["Remain in Light", "Talking Heads", 1980],
  ["Thriller", "Michael Jackson", 1982],
  ["1999", "Prince", 1982],
  ["Synchronicity", "The Police", 1983],
  ["Purple Rain", "Prince", 1984],
  ["Born in the U.S.A.", "Bruce Springsteen", 1984],
  ["Like a Virgin", "Madonna", 1984],
  ["Hounds of Love", "Kate Bush", 1985],
  ["Graceland", "Paul Simon", 1986],
  ["Master of Puppets", "Metallica", 1986],
  ["The Queen Is Dead", "The Smiths", 1986],
  ["Licensed to Ill", "Beastie Boys", 1986],
  ["The Joshua Tree", "U2", 1987],
  ["Appetite for Destruction", "Guns N' Roses", 1987],
  ["Sign o' the Times", "Prince", 1987],
  ["Bad", "Michael Jackson", 1987],
  ["Straight Outta Compton", "N.W.A", 1988],
  ["It Takes a Nation of Millions to Hold Us Back", "Public Enemy", 1988],
  ["Doolittle", "Pixies", 1989],
  ["Paul's Boutique", "Beastie Boys", 1989],
  ["Disintegration", "The Cure", 1989],

  // 1990s
  ["Violator", "Depeche Mode", 1990],
  ["Nevermind", "Nirvana", 1991],
  ["Achtung Baby", "U2", 1991],
  ["Loveless", "My Bloody Valentine", 1991],
  ["The Low End Theory", "A Tribe Called Quest", 1991],
  ["Metallica", "Metallica", 1991],
  ["Ten", "Pearl Jam", 1991],
  ["Blood Sugar Sex Magik", "Red Hot Chili Peppers", 1991],
  ["The Chronic", "Dr. Dre", 1992],
  ["Automatic for the People", "R.E.M.", 1992],
  ["In Utero", "Nirvana", 1993],
  ["Enter the Wu-Tang (36 Chambers)", "Wu-Tang Clan", 1993],
  ["Illmatic", "Nas", 1994],
  ["Ready to Die", "The Notorious B.I.G.", 1994],
  ["Dookie", "Green Day", 1994],
  ["Weezer", "Weezer", 1994],
  ["Dummy", "Portishead", 1994],
  ["(What's the Story) Morning Glory?", "Oasis", 1995],
  ["Jagged Little Pill", "Alanis Morissette", 1995],
  ["Mellon Collie and the Infinite Sadness", "The Smashing Pumpkins", 1995],
  ["All Eyez on Me", "2Pac", 1996],
  ["OK Computer", "Radiohead", 1997],
  ["Homework", "Daft Punk", 1997],
  ["The Miseducation of Lauryn Hill", "Lauryn Hill", 1998],
  ["In the Aeroplane Over the Sea", "Neutral Milk Hotel", 1998],
  ["Ray of Light", "Madonna", 1998],
  ["Californication", "Red Hot Chili Peppers", 1999],
  ["The Slim Shady LP", "Eminem", 1999],

  // 2000s
  ["Kid A", "Radiohead", 2000],
  ["The Marshall Mathers LP", "Eminem", 2000],
  ["Hybrid Theory", "Linkin Park", 2000],
  ["Is This It", "The Strokes", 2001],
  ["Discovery", "Daft Punk", 2001],
  ["Toxicity", "System of a Down", 2001],
  ["The Blueprint", "Jay-Z", 2001],
  ["A Rush of Blood to the Head", "Coldplay", 2002],
  ["Yankee Hotel Foxtrot", "Wilco", 2002],
  ["Elephant", "The White Stripes", 2003],
  ["Speakerboxxx/The Love Below", "OutKast", 2003],
  ["Get Rich or Die Tryin'", "50 Cent", 2003],
  ["The College Dropout", "Kanye West", 2004],
  ["American Idiot", "Green Day", 2004],
  ["Funeral", "Arcade Fire", 2004],
  ["Hot Fuss", "The Killers", 2004],
  ["Madvillainy", "Madvillain", 2004],
  ["Demon Days", "Gorillaz", 2005],
  ["Back to Black", "Amy Winehouse", 2006],
  ["Whatever People Say I Am, That's What I'm Not", "Arctic Monkeys", 2006],
  ["In Rainbows", "Radiohead", 2007],
  ["Graduation", "Kanye West", 2007],
  ["Sound of Silver", "LCD Soundsystem", 2007],
  ["Viva la Vida or Death and All His Friends", "Coldplay", 2008],
  ["808s & Heartbreak", "Kanye West", 2008],
  ["Wolfgang Amadeus Phoenix", "Phoenix", 2009],

  // 2010s–2020s
  ["My Beautiful Dark Twisted Fantasy", "Kanye West", 2010],
  ["Teenage Dream", "Katy Perry", 2010],
  ["21", "Adele", 2011],
  ["Born to Die", "Lana Del Rey", 2012],
  ["Channel Orange", "Frank Ocean", 2012],
  ["good kid, m.A.A.d city", "Kendrick Lamar", 2012],
  ["Random Access Memories", "Daft Punk", 2013],
  ["AM", "Arctic Monkeys", 2013],
  ["1989", "Taylor Swift", 2014],
  ["To Pimp a Butterfly", "Kendrick Lamar", 2015],
  ["Currents", "Tame Impala", 2015],
  ["Lemonade", "Beyoncé", 2016],
  ["Blonde", "Frank Ocean", 2016],
  ["DAMN.", "Kendrick Lamar", 2017],
  ["Melodrama", "Lorde", 2017],
  ["IGOR", "Tyler, the Creator", 2019],
  ["When We All Fall Asleep, Where Do We Go?", "Billie Eilish", 2019],
  ["Norman Fucking Rockwell!", "Lana Del Rey", 2019],
  ["Future Nostalgia", "Dua Lipa", 2020],
  ["After Hours", "The Weeknd", 2020],
  ["Folklore", "Taylor Swift", 2020],
  ["Sour", "Olivia Rodrigo", 2021],
  ["SOS", "SZA", 2022],
  ["Renaissance", "Beyoncé", 2022],
  ["Brat", "Charli xcx", 2024],
  ["Hit Me Hard and Soft", "Billie Eilish", 2024],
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

function norm(str) {
  return str
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function getJson(url) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, Accept: "application/json" },
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(2000 * (attempt + 1));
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

function pickBestItunes(results, title, artist) {
  const nTitle = norm(title);
  const nArtist = norm(artist);
  let best = null;
  let bestScore = -1;
  for (const item of results) {
    if (!item.artworkUrl100) continue;
    const cName = norm(item.collectionName ?? "");
    const aName = norm(item.artistName ?? "");
    let score = 0;
    if (cName === nTitle) score += 50;
    else if (cName.startsWith(nTitle) || nTitle.startsWith(cName)) score += 30;
    else if (cName.includes(nTitle)) score += 15;
    else continue;

    if (aName === nArtist) score += 40;
    else if (aName.includes(nArtist) || nArtist.includes(aName)) score += 25;
    else continue;

    if (/\b(deluxe|remaster|anniversary|live|karaoke|tribute|instrumental)\b/i.test(item.collectionName ?? "") &&
        !/\b(deluxe|remaster|anniversary|live)\b/i.test(title)) {
      score -= 10;
    }

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

async function lookupItunes(title, artist) {
  const url = new URL("https://itunes.apple.com/search");
  url.searchParams.set("term", `${title} ${artist}`);
  url.searchParams.set("entity", "album");
  url.searchParams.set("limit", "10");
  const data = await getJson(url);
  const hit = pickBestItunes(data.results ?? [], title, artist);
  if (!hit) return null;
  const artUrl = hit.artworkUrl100.replace(/100x100bb\.(jpg|png)$/i, "600x600bb.$1");
  return {
    source: artUrl,
    matchedTitle: hit.collectionName,
    matchedArtist: hit.artistName,
  };
}

async function downloadImage(imageUrl) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(imageUrl, { headers: { "User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = res.headers.get("content-type") ?? "";
      if (!contentType.startsWith("image/")) throw new Error(`not an image (${contentType})`);
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length < 8000) throw new Error(`image too small (${bytes.length} bytes)`);
      const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
      return { bytes, ext };
    } catch (error) {
      lastError = error;
      await sleep(1000 * (attempt + 1));
    }
  }
  throw lastError ?? new Error("download failed");
}

await mkdir(OUT, { recursive: true });
const saved = [];
const failed = [];

for (const [title, artist, year] of albums) {
  const label = `${title} — ${artist} (${year})`;
  try {
    const hit = await lookupItunes(title, artist);
    await sleep(180);
    if (!hit) {
      failed.push({ title, artist, year, reason: "no matching iTunes album" });
      console.log(`MISS ${label}`);
      continue;
    }
    const { bytes, ext } = await downloadImage(hit.source);
    const file = `${String(saved.length + 1).padStart(3, "0")}-${slug(title)}.${ext}`;
    await writeFile(path.join(OUT, file), bytes);
    saved.push({
      file,
      title,
      artist,
      year,
      bytes: bytes.length,
      source: hit.source,
    });
    console.log(`OK   ${file} ${label} (${bytes.length} bytes)`);
  } catch (error) {
    failed.push({ title, artist, year, reason: error instanceof Error ? error.message : String(error) });
    console.log(`FAIL ${label}: ${error instanceof Error ? error.message : error}`);
  }
}

await writeFile(
  path.join(OUT, "manifest.json"),
  JSON.stringify({ count: saved.length, albums: saved, failed }, null, 2),
);
console.log(`Saved ${saved.length} album covers, ${failed.length} failed`);

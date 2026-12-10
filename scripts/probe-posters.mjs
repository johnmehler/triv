const UA = "TrivPosterFetch/1.0 (personal local download)";

async function lookup(query) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", query);
  url.searchParams.set("gsrlimit", "4");
  url.searchParams.set("gsrnamespace", "0");
  url.searchParams.set("prop", "pageimages|description");
  url.searchParams.set("piprop", "original");
  url.searchParams.set("pilicense", "any");
  url.searchParams.set("format", "json");
  const res = await fetch(url, { headers: { "User-Agent": UA, "Api-User-Agent": UA } });
  const data = await res.json();
  const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  for (const page of pages) {
    console.log(
      query,
      "=>",
      page.index,
      page.title,
      "|",
      page.description ?? "",
      "|",
      page.original?.source ?? "NO IMAGE",
    );
  }
  console.log("---");
}

for (const q of [
  "Inception 2010 film",
  "The Godfather film",
  "It 2017 film",
  "Dune 2021 film",
  "Heat 1995 film",
  "Alien 1979 film",
  "Up 2009 film",
  "Her 2013 film",
]) {
  await lookup(q);
}

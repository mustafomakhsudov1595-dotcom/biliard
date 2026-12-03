// Uzbek/Russian-aware search normalisation: lowercases, unifies apostrophes, transliterates Cyrillic -> Latin, applies synonyms.
const CYR: Record<string, string> = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"yo",ж:"j",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"x",ц:"ts",ч:"ch",ш:"sh",щ:"sh",ъ:"",ы:"i",ь:"",э:"e",ю:"yu",я:"ya",ў:"o",қ:"q",ғ:"g",ҳ:"h" };
export function norm(s: string) {
  let t = s.toLowerCase().replace(/[ʻʼ'`’‘]/g, "");
  t = t.replace(/[а-яёўқғҳ]/g, (c) => CYR[c] ?? c);
  return t.replace(/\s+/g, " ").trim();
}
const SYN: Record<string, string[]> = {
  telefon: ["smartfon", "phone", "iphone"], smartfon: ["telefon"], noutbuk: ["laptop", "kompyuter"], laptop: ["noutbuk"],
  quloqchin: ["naushnik", "airpods", "headphones"], naushnik: ["quloqchin"], krossovka: ["poyabzal", "kedi"], kedi: ["krossovka"],
  soat: ["watch", "chasi"], televizor: ["tv", "telik"], tv: ["televizor"], muzlatgich: ["xolodilnik"], xolodilnik: ["muzlatgich"],
};
export function terms(q: string): string[] {
  const base = norm(q).split(" ").filter(Boolean).slice(0, 6);
  return base.flatMap((t) => [t, ...(SYN[t] ?? [])].slice(0, 1)); // synonyms handled in expand()
}
export function expand(t: string): string[] { return [t, ...(SYN[t] ?? [])]; }
// Typo tolerance: damerau-lite edit distance on whole words (used for "did you mean").
export function dist(a: string, b: string) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return d[m][n];
}

// Gera assets/grafico-contribuicoes.svg: contribuições dos últimos 31 dias em linha,
// no estilo do github-readme-activity-graph (que está fora do ar).
// Roda todo dia pelo GitHub Actions (.github/workflows/grafico.yml), sem dependências.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const login = process.env.GITHUB_REPOSITORY_OWNER || "Victor-Cordeiro";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("Defina GITHUB_TOKEN.");

const query = `query($login:String!){ user(login:$login){ name contributionsCollection{
  contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } } } }`;
const r = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "grafico-contribuicoes" },
  body: JSON.stringify({ query, variables: { login } }),
});
const j = await r.json();
if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors || j));
const user = j.data.user;
const dias = user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays).slice(-31);

const W = 900, H = 320, L = 64, R = 24, T = 56, B = 56;
const max = Math.max(4, ...dias.map((d) => d.contributionCount));
const passo = Math.ceil(max / 5);
const topo = passo * 5;
const x = (i) => L + (i * (W - L - R)) / (dias.length - 1);
const y = (v) => T + (H - T - B) * (1 - v / topo);
const pts = dias.map((d, i) => [x(i), y(d.contributionCount)]);
const linha = pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`).join(" ");
const area = `${linha} L${x(dias.length - 1).toFixed(1)} ${y(0)} L${L} ${y(0)} Z`;

const grade = [], rotulosY = [], rotulosX = [];
for (let v = 0; v <= topo; v += passo) {
  grade.push(`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#21262d"/>`);
  rotulosY.push(`<text x="${L - 10}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`);
}
dias.forEach((d, i) => {
  grade.push(`<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${y(0)}" stroke="#161b22"/>`);
  rotulosX.push(`<text x="${x(i)}" y="${y(0) + 18}" text-anchor="middle" class="ax">${Number(d.date.slice(8))}</text>`);
});

const nome = (user.name || login).split(" ").slice(0, 2).join(" ");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Contribuições de ${nome} nos últimos 31 dias">
<style>text{font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif}.t{font-size:15px;font-weight:600;fill:#58a6ff}.ax{font-size:11px;fill:#8b949e}.lb{font-size:12px;fill:#8b949e}</style>
<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58a6ff" stop-opacity=".28"/><stop offset="1" stop-color="#58a6ff" stop-opacity="0"/></linearGradient></defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="#0d1117" stroke="#30363d"/>
<text x="${W / 2}" y="32" text-anchor="middle" class="t">Contribuições de ${nome} (últimos 31 dias)</text>
${grade.join("")}
<path d="${area}" fill="url(#a)"/>
<path d="${linha}" fill="none" stroke="#58a6ff" stroke-width="2.2" stroke-linejoin="round"/>
${pts.map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="3.4" fill="#0d1117" stroke="#58a6ff" stroke-width="2"/>`).join("")}
${rotulosY.join("")}${rotulosX.join("")}
<text x="${(L + W - R) / 2}" y="${H - 10}" text-anchor="middle" class="lb">Dias</text>
<text x="18" y="${(T + y(0)) / 2}" text-anchor="middle" class="lb" transform="rotate(-90 18 ${(T + y(0)) / 2})">Contribuições</text>
</svg>`;

const destino = join(raiz, "assets", "grafico-contribuicoes.svg");
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, svg);
console.log(`ok: ${dias.length} dias, máximo ${max}`);

import { montaCriacao } from "./criar.ts?v=27";
import { montaExtras } from "./extra.ts?v=1";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const GEMINI_KEY = env("GEMINI_API_KEY");
const CRON_SECRET = env("CRON_SECRET");
const IG_TOKEN = env("IG_TOKEN");
const IG_USER_ID = env("IG_USER_ID");
const GRAPH = "https://graph.facebook.com/" + (env("IG_GRAPH_VERSION") || "v26.0");
const MODELOS = [env("GEMINI_MODEL"), "gemini-3.8-flash", "gemini-flash-latest"].filter(Boolean);
const SEIS_HORAS = 6 * 3600 * 1000;
const POR_RODADA = 8;
const JUNTAS = 4;
const SITE_URL = env("SITE_URL") || "https://klayton-wj.github.io/radar/";
const STRIPE_KEY = env("STRIPE_SECRET_KEY").trim();
const STRIPE_WH = env("STRIPE_WEBHOOK_SECRET").trim();
const SMTP_USER = env("SMTP_USER"), SMTP_PASS = env("SMTP_PASS");
const UA = "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";

const CORS = {
"Access-Control-Allow-Origin": "*",
"Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
"Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (obj: unknown, status = 200) =>
new Response(JSON.stringify(obj), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MARCA: Record<string, string> = { acute: "́", grave: "̀", circ: "̂", tilde: "̃", uml: "̈", cedil: "̧", ring: "̊" };
const NOMES: Record<string, string> = {
nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", ordm: "º", ordf: "ª", reg: "®", copy: "©", trade: "™",
middot: "·", ndash: "–", mdash: "—", hellip: "…", laquo: "«", raquo: "»", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”",
bull: "•", deg: "°", times: "×", euro: "€", szlig: "ß", aelig: "æ", oslash: "ø",
};
function entidades(s: string) {
return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
if (e[0] === "#") {
const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
}
if (NOMES[e]) return NOMES[e];
const k = e.match(/^([a-z])(acute|grave|circ|tilde|uml|cedil|ring)$/i);
if (k) return (k[1] + MARCA[k[2].toLowerCase()]).normalize("NFC");
return m;
});
}
const limpa = (s: string) => entidades(String(s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const corta = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…");
const num = (s: string) => Number(String(s).replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
const urlDe = (s: string) => (/^https?:\/\//i.test(s) ? s : "https://" + s.replace(/^\/+/, ""));
const abs = (u: string, base: string) => { try { const x = new URL(entidades(u.trim()), base); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };

async function hash(s: string) {
const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
return [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function baixa(url: string, ms = 15000) {
const ctrl = new AbortController();
const t = setTimeout(() => ctrl.abort(), ms);
try {
const r = await fetch(url, {
signal: ctrl.signal, redirect: "follow",
headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "pt-BR,pt;q=0.9" },
});
const buf = new Uint8Array(await r.arrayBuffer());
const cab = r.headers.get("content-type") || "";
let cs = (cab.match(/charset=([\w-]+)/i) || [])[1] || "";
if (!cs) {
const cabeca = new TextDecoder("latin1").decode(buf.slice(0, 4096));
cs = (cabeca.match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] || "utf-8";
}
let txt = "";
try { txt = new TextDecoder(cs.toLowerCase()).decode(buf); } catch { txt = new TextDecoder("utf-8").decode(buf); }
return { ok: r.ok, status: r.status, url: r.url || url, tipo: cab, txt };
} finally { clearTimeout(t); }
}

type Produto = { nome: string; foto: string; preco: number | null; de: number | null; desconto: number | null; link: string };

function deJsonLd(html: string, base: string): Produto[] {
const out: Produto[] = [];
const visita = (o: any) => {
if (!o || typeof o !== "object") return;
if (Array.isArray(o)) return o.forEach(visita);
const t = [].concat(o["@type"] || []).join(",");
if (/Product/i.test(t) && o.name) {
const of = [].concat(o.offers || [])[0] as any || {};
const img = [].concat(o.image || [])[0] as any;
const preco = num(of.price ?? of.lowPrice ?? "");
out.push({ nome: limpa(o.name), foto: abs(typeof img === "string" ? img : img?.url || "", base),
preco: preco || null, de: null, desconto: null, link: abs(o.url || of.url || "", base) });
}
if (o.itemListElement) visita([].concat(o.itemListElement).map((x: any) => x.item || x));
if (o["@graph"]) visita(o["@graph"]);
};
for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
try { visita(JSON.parse(m[1].trim())); } catch { /* ignora bloco inválido */ }
}
return out;
}

async function deVtex(html: string, base: string): Promise<Produto[]> {
if (!/vtex/i.test(html)) return [];
try {
const r = await baixa(new URL("/api/catalog_system/pub/products/search?_from=0&_to=23&O=OrderByReleaseDateDESC", base).href, 12000);
const j = JSON.parse(r.txt);
return (Array.isArray(j) ? j : []).map((p: any) => {
const it = (p.items || [])[0] || {}, of = ((it.sellers || [])[0] || {}).commertialOffer || {};
const preco = Number(of.Price) || null, de = Number(of.ListPrice) > Number(of.Price) ? Number(of.ListPrice) : null;
return { nome: limpa(p.productName || ""), foto: ((it.images || [])[0] || {}).imageUrl || "", preco, de,
desconto: de && preco ? Math.round((1 - preco / de) * 100) : null, link: p.link || "" };
});
} catch { return []; }
}
async function deWoo(html: string, base: string): Promise<Produto[]> {
if (!/woocommerce|wp-content/i.test(html)) return [];
try {
const r = await baixa(new URL("/wp-json/wc/store/v1/products?per_page=24&orderby=date", base).href, 12000);
const j = JSON.parse(r.txt);
return (Array.isArray(j) ? j : []).map((p: any) => {
const pr = p.prices || {}, div = Math.pow(10, Number(pr.currency_minor_unit ?? 2));
const preco = Number(pr.price) / div || null, regular = Number(pr.regular_price) / div;
const de = regular > (preco || 0) ? regular : null;
return { nome: limpa(p.name || ""), foto: ((p.images || [])[0] || {}).src || "", preco, de,
desconto: de && preco ? Math.round((1 - preco / de) * 100) : null, link: p.permalink || "" };
});
} catch { return []; }
}
async function deSitemap(base: string): Promise<Produto[]> {
try {
const origem = new URL(base).origin;
const urls: string[] = [];
const robots = await baixa(origem + "/robots.txt", 8000).catch(() => null);
const mapas = [...((robots?.txt || "").matchAll(/^sitemap:\s*(\S+)/gim))].map((m) => m[1]);
if (!mapas.length) mapas.push(origem + "/sitemap.xml");
const fila = [...mapas];
for (let i = 0; i < fila.length && i < 6 && urls.length < 200; i++) {
const x = await baixa(fila[i], 10000).catch(() => null);
if (!x?.ok) continue;
const locs = [...x.txt.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => entidades(m[1]));
if (/<sitemapindex/i.test(x.txt)) {
locs.sort((a, b) => (/product|produto/i.test(b) ? 1 : 0) - (/product|produto/i.test(a) ? 1 : 0)).slice(0, 4).forEach((l) => fila.push(l));
} else urls.push(...locs);
}
const prod = urls.filter((u) => /\/(p|produto|produtos|product|products)\/|\/p$|\/p\?|-p\d+|\.html$/i.test(u)).slice(-200);
const escolha = (prod.length ? prod : urls).slice(-10).reverse(); // os mais recentes costumam vir no fim
const pags = await Promise.all(escolha.slice(0, 8).map((u) => baixa(u, 9000).catch(() => null)));
const out: Produto[] = [];
pags.forEach((pg, i) => {
if (!pg?.ok) return;
const j = deJsonLd(pg.txt, pg.url)[0];
const meta = (n: string) => limpa((pg.txt.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']*)`, "i")) || [])[1] || "");
const nome = j?.nome || meta("og:title"), foto = j?.foto || abs(meta("og:image"), pg.url);
const preco = j?.preco || num(meta("product:price:amount") || meta("og:price:amount")) || null;
if (nome && foto) out.push({ nome: corta(nome, 80), foto, preco, de: null, desconto: null, link: escolha[i] });
});
return out;
} catch { return []; }
}

async function deShopify(html: string, base: string): Promise<Produto[]> {
if (!/cdn\.shopify\.com|Shopify\.theme/i.test(html)) return [];
try {
const r = await baixa(new URL("/products.json?limit=24", base).href, 10000);
const j = JSON.parse(r.txt);
return (j.products || []).map((p: any) => {
const v = (p.variants || [])[0] || {};
const preco = num(v.price || ""), de = num(v.compare_at_price || "");
return { nome: limpa(p.title), foto: (p.images || [])[0]?.src || "", preco: preco || null,
de: de > preco ? de : null, desconto: de > preco ? Math.round((1 - preco / de) * 100) : null,
link: new URL("/products/" + p.handle, base).href };
});
} catch { return []; }
}

function deCartoes(html: string, base: string): Produto[] {
const out: Produto[] = [];
const RUIM = /(logo|banner|icone|icon|selo|sprite|pagamento|bandeira|whats|instagram|facebook|seguran|ssl|placeholder|loading|avatar)/i;
for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
const tag = m[0];
const at = (n: string) => (tag.match(new RegExp(`\\b${n}=["']([^"']+)["']`, "i")) || [])[1] || "";
const src = at("data-src") || at("data-lazy") || at("data-original") || (at("data-srcset") || at("srcset")).split(/[\s,]+/)[0] || at("src");
const alt = limpa(at("alt") || at("title"));
if (!src || src.startsWith("data:") || /\.svg(\?|$)/i.test(src) || alt.length < 6 || RUIM.test(alt) || RUIM.test(src)) continue;
const pos = m.index || 0;
let bruto = html.slice(pos, pos + 1200);
const prox = bruto.slice(10).search(/<img\b/i);
if (prox > 0) bruto = bruto.slice(0, prox + 10);
const depois = limpa(bruto).replace(/\d{1,2}\s?x\s?(de\s?)?R\$\s?[\d.,]+/gi, " ").replace(/(acima|compras|pedidos|frete)[^R]{0,20}R\$\s?[\d.,]+/gi, " ");
const precos = [...depois.matchAll(/R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})|\d+,\d{2})/g)].map((x) => num(x[1])).filter((v) => v > 0 && v < 50000);
if (!precos.length) continue;
const pc = (depois.match(/(\d{1,2})\s?%\s?(off|de desconto)/i) || [])[1];
let preco = precos[0], de: number | null = null;
if (precos[1] && precos[1] < precos[0] && precos[1] > precos[0] * 0.2) { de = precos[0]; preco = precos[1]; }
const antes = html.slice(Math.max(0, pos - 800), pos);
const href = [...antes.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)].pop()?.[1] || "";
out.push({ nome: corta(alt, 80), foto: abs(src, base), preco, de, desconto: pc ? Number(pc) : de ? Math.round((1 - preco / de) * 100) : null, link: href ? abs(href, base) : "" });
}
return out;
}

async function lerSite(site: string) {
const url = urlDe(site);
try {
const r = await baixa(url);
if (!r.ok) {
if ([401, 403, 429, 503].includes(r.status)) {
const base0 = r.url || url, todas = "vtex woocommerce cdn.shopify.com";
let prods = [...(await deShopify(todas, base0)), ...(await deVtex(todas, base0)), ...(await deWoo(todas, base0))];
let fonte = "api_da_loja";
if (prods.filter((p) => p.foto).length < 3) { prods = [...prods, ...(await deSitemap(base0))]; fonte = "paginas_de_produto"; }
const vistos = new Set<string>();
const produtos = prods.filter((p) => { const k = p.nome.toLowerCase().slice(0, 50); if (!p.nome || !p.foto || vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, 24);
if (produtos.length) {
const precos = produtos.map((p) => p.preco || 0).filter((v) => v > 0).sort((a, b) => a - b);
const comDesc = produtos.filter((p) => p.desconto && p.desconto > 0).sort((a, b) => (b.desconto || 0) - (a.desconto || 0));
const promocoes = comDesc.slice(0, 5).map((p) => `${p.desconto}% OFF em ${corta(p.nome, 45)}`);
return {
ok: true, bloqueado: true, status: r.status, url: base0, titulo: "", descricao: "", capa: "", titulos: [], promocoes, produtos, fonte,
em_promocao: comDesc.length, faixa_precos: precos.length ? { min: precos[0], max: precos[precos.length - 1], mediana: precos[Math.floor(precos.length / 2)], quantidade: precos.length } : null,
amostra: produtos.map((p) => p.nome + (p.preco ? " R$ " + p.preco : "")).join(" | "),
assinatura: await hash(produtos.map((p) => p.nome + p.preco).join("|")),
};
}
}
return { ok: false, status: r.status, erro: "código " + r.status, url };
}
const html = r.txt.slice(0, 2_000_000);
const base = r.url;
const semScript = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
.replace(/<noscript[\s\S]*?<\/noscript>/gi, " ").replace(/<svg[\s\S]*?<\/svg>/gi, " ");
const meta = (n: string) => limpa((html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${n}["'][^>]*content=["']([^"']*)`, "i"))
|| html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${n}["']`, "i")) || [])[1] || "");
const titulo = limpa((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
const descricao = meta("description") || meta("og:description");
const capa = abs(meta("og:image"), base);
const titulos = [...new Set([...semScript.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map((m) => limpa(m[1])))]
.filter((t) => t.length > 2 && t.length < 90).slice(0, 20);
const texto = limpa(semScript);

let todos = [...deJsonLd(html, base), ...(await deShopify(html, base)), ...deCartoes(semScript, base)];
let fonte = "pagina";
if (todos.filter((p) => p.foto).length < 3) {
const extra = [...(await deVtex(html, base)), ...(await deWoo(html, base))];
if (extra.length) { todos = [...todos, ...extra]; fonte = "api_da_loja"; }
}
if (todos.filter((p) => p.foto).length < 3) {
const sm = await deSitemap(base);
if (sm.length) { todos = [...todos, ...sm]; fonte = "paginas_de_produto"; }
}
const vistos = new Set<string>();
const produtos = todos.filter((p) => {
const k = p.nome.toLowerCase().slice(0, 50);
if (!p.nome || !p.foto || vistos.has(k)) return false;
vistos.add(k); return true;
}).slice(0, 24);

const promocoes: string[] = [];
const frete = texto.match(/frete gr[aá]tis[^.!|]{0,60}/i);
if (frete) promocoes.push(corta(frete[0].trim(), 70));
const parc = texto.match(/(\d{1,2})\s?x\s?(?:de\s?R\$\s?[\d.,]+\s?)?sem juros/i);
if (parc) promocoes.push(`Parcelamento em até ${parc[1]}x sem juros`);
const cupom = texto.match(/cupom[^.!|]{0,50}/i);
if (cupom) promocoes.push(corta(cupom[0].trim(), 60));
const comDesc = produtos.filter((p) => p.desconto && p.desconto > 0).sort((a, b) => (b.desconto || 0) - (a.desconto || 0));
comDesc.slice(0, 4).forEach((p) => promocoes.push(`${p.desconto}% OFF em ${corta(p.nome, 45)}`));
const desc = texto.match(/(liquida[cç][aã]o|queima de estoque|black friday|sale|outlet)[^.!|]{0,40}/i);
if (desc) promocoes.push(corta(desc[0].trim(), 60));

let precos = produtos.map((p) => p.preco || 0).filter((v) => v > 0);
if (precos.length < 3) precos = [...texto.replace(/\d{1,2}\s?x\s?(de\s?)?R\$\s?[\d.,]+/gi, " ").replace(/(acima|compras|pedidos|frete|a partir)[^R]{0,25}R\$\s?[\d.,]+/gi, " ").matchAll(/R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})|\d+,\d{2})/g)].map((m) => num(m[1])).filter((v) => v >= 5 && v < 50000);
precos.sort((a, b) => a - b);
const faixa = precos.length ? { min: precos[0], max: precos[precos.length - 1], mediana: precos[Math.floor(precos.length / 2)], quantidade: precos.length } : null;

return {
ok: true, status: r.status, url: base, titulo, descricao, capa, titulos, promocoes: [...new Set(promocoes)].slice(0, 8),
produtos, fonte, em_promocao: comDesc.length, faixa_precos: faixa, amostra: texto.slice(0, 5000),
assinatura: await hash(titulo + titulos.join("|") + produtos.map((p) => p.nome + p.preco).join("|") + promocoes.join("|")),
};
} catch (e) {
return { ok: false, erro: e instanceof Error ? e.message : String(e), url };
}
}

function compara(antes: any, agora: any) {
if (!antes?.ok || !agora?.ok) return [];
const m: string[] = [];
const nomesA = new Set((antes.produtos || []).map((p: any) => p.nome));
const novos = (agora.produtos || []).filter((p: any) => !nomesA.has(p.nome));
if (antes.produtos?.length && novos.length) m.push(`${novos.length} produto(s) novo(s) na vitrine: ` + novos.slice(0, 3).map((p: any) => p.nome).join(", "));
const promA = new Set(antes.promocoes || []);
const np = (agora.promocoes || []).filter((x: string) => !promA.has(x));
if (np.length) m.push("Nova promoção: " + np.slice(0, 2).join(" | "));
const fa = antes.faixa_precos, fb = agora.faixa_precos;
if (fa && fb && Math.abs(fb.mediana - fa.mediana) / fa.mediana > 0.07)
m.push(`Preço típico mudou de R$ ${fa.mediana.toFixed(2).replace(".", ",")} para R$ ${fb.mediana.toFixed(2).replace(".", ",")}`);
return m;
}

async function lerInstagram(usuario: string, limite = 24) {
const u = (usuario || "").replace(/^@/, "").replace(/.*instagram\.com\//i, "").replace(/[/?#].*$/, "").trim();
if (!u) return { ok: false, erro: "sem @" };
if (!IG_TOKEN || !IG_USER_ID) return { ok: false, erro: "instagram_nao_conectado", usuario: u };
const campos = `business_discovery.username(${u}){username,name,biography,website,profile_picture_url,followers_count,follows_count,media_count,` +
`media.limit(${limite}){caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count}}`;
try {
const r = await fetch(`${GRAPH}/${IG_USER_ID}?fields=${encodeURIComponent(campos)}&access_token=${IG_TOKEN}`, { signal: AbortSignal.timeout(15000) });
const j = await r.json();
if (!r.ok || !j.business_discovery) {
const msg = j?.error?.message || "não encontrado";
return { ok: false, usuario: u, erro: /not.*business|cannot be found|does not exist|Invalid user/i.test(msg) ? "conta_pessoal_ou_inexistente" : msg };
}
const b = j.business_discovery;
const posts = (b.media?.data || []).map((p: any) => ({
tipo: p.media_product_type === "REELS" ? "Reels" : p.media_type === "CAROUSEL_ALBUM" ? "Carrossel" : p.media_type === "VIDEO" ? "Vídeo" : "Foto",
foto: p.media_type === "VIDEO" ? (p.thumbnail_url || "") : (p.media_url || p.thumbnail_url || ""),
legenda: corta((p.caption || "").replace(/\s+/g, " "), 600), link: p.permalink, data: p.timestamp,
curtidas: typeof p.like_count === "number" ? p.like_count : null, comentarios: p.comments_count ?? 0,
}));
const seg = b.followers_count || 0;
const ult = posts.slice(0, 12);
const inter = ult.map((p: any) => (p.curtidas || 0) + (p.comentarios || 0));
const media = inter.length ? inter.reduce((a: number, x: number) => a + x, 0) / inter.length : 0;
posts.forEach((p: any) => { p.vezes_media = media ? +(((p.curtidas || 0) + (p.comentarios || 0)) / media).toFixed(1) : null; });
const datas = ult.map((p: any) => Date.parse(p.data)).filter((t: number) => t > 0).sort((a: number, b: number) => b - a);
const semanas = datas.length > 1 ? Math.max(4, (Date.now() - datas[datas.length - 1]) / (7 * 86400e3)) : 4;
const ultimo_post_dias = datas.length ? Math.floor((Date.now() - datas[0]) / 86400e3) : null;
const tipos: Record<string, number> = {};
ult.forEach((p: any) => { tipos[p.tipo] = (tipos[p.tipo] || 0) + 1; });
return {
ok: true, usuario: b.username, nome: b.name, bio: b.biography || "", site: b.website || "", foto: b.profile_picture_url || "",
seguidores: seg, seguindo: b.follows_count || 0, total_posts: b.media_count || 0,
posts_semana: datas.length ? +(datas.length / semanas).toFixed(1) : 0, ultimo_post_dias, engajamento: seg ? +((media / seg) * 100).toFixed(2) : 0,
interacoes_media: Math.round(media), curtidas_ocultas: ult.length > 0 && ult.filter((p: any) => p.curtidas == null).length >= ult.length / 2, tipos, ritmo: ritmo(posts), posts,
};
} catch (e) {
return { ok: false, usuario: u, erro: e instanceof Error ? e.message : String(e) };
}
}

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
function ritmo(posts: any[]) {
const dias = DIAS.map((d) => ({ dia: d, posts: 0, inter: 0 }));
const faixas: Record<string, { posts: number; inter: number }> = { "Manhã (6h–12h)": { posts: 0, inter: 0 }, "Tarde (12h–18h)": { posts: 0, inter: 0 }, "Noite (18h–24h)": { posts: 0, inter: 0 }, "Madrugada (0h–6h)": { posts: 0, inter: 0 } };
const formatos: Record<string, { posts: number; inter: number }> = {};
for (const p of posts) {
const t = Date.parse(p.data); if (!t) continue;
const br = new Date(t - 3 * 3600e3);
const i = (p.curtidas || 0) + (p.comentarios || 0);
const d = dias[br.getUTCDay()]; d.posts++; d.inter += i;
const h = br.getUTCHours();
const f = h < 6 ? "Madrugada (0h–6h)" : h < 12 ? "Manhã (6h–12h)" : h < 18 ? "Tarde (12h–18h)" : "Noite (18h–24h)";
faixas[f].posts++; faixas[f].inter += i;
formatos[p.tipo] = formatos[p.tipo] || { posts: 0, inter: 0 }; formatos[p.tipo].posts++; formatos[p.tipo].inter += i;
}
const med = (o: any) => (o.posts ? Math.round(o.inter / o.posts) : 0);
return {
dias: dias.map((d) => ({ dia: d.dia, posts: d.posts, media: med(d) })),
faixas: Object.entries(faixas).map(([k, v]) => ({ faixa: k, posts: v.posts, media: med(v) })),
formatos: Object.entries(formatos).map(([k, v]) => ({ formato: k, posts: v.posts, media: med(v) })).sort((a, b) => b.media - a.media),
};
}

const bibliotecaAnuncios = (c: any) =>
"https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&media_type=all&search_type=keyword_unordered&q=" +
encodeURIComponent((c.nome || c.instagram || "").replace(/^@/, ""));

let modeloBom = "";
const semPensar: Record<string, boolean> = {};
let ultimoDiag = 0; // modelos que não aceitam o ajuste de "pensamento"
type Img = { mime: string; b64: string };
async function chamaModelo(modelo: string, prompt: string, json = true, ms = 30000, imgs: Img[] = []) {
const cfg: any = json ? { temperature: 0.6, responseMimeType: "application/json" } : { temperature: 0.6 };
if (!semPensar[modelo]) cfg.thinkingConfig = { thinkingBudget: 0 };
const ctl = new AbortController();
const t = setTimeout(() => ctl.abort(), Math.max(4000, ms));
let r: Response;
try {
r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
method: "POST", signal: ctl.signal,
headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY },
body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, ...imgs.map((i) => ({ inlineData: { mimeType: i.mime, data: i.b64 } }))] }], generationConfig: cfg }),
});
} catch (e) {
throw new Error(`${modelo}: ${ctl.signal.aborted ? "tempo esgotado" : (e instanceof Error ? e.message : String(e))}`);
} finally { clearTimeout(t); }
const j = await r.json().catch(() => ({}));
if (!r.ok && cfg.thinkingConfig && /thinking/i.test(j?.error?.message || "")) { semPensar[modelo] = true; return chamaModelo(modelo, prompt, json, ms, imgs); }
if (!r.ok) throw new Error(`${modelo}: ${j?.error?.message || r.status}`);
const txt = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
const limpo = txt.replace(/^[\s\S]*?(\{)/, "$1").replace(/\}[^}]*$/, "}");
try { return { modelo, ...JSON.parse(limpo) }; } catch { throw new Error(`${modelo}: resposta fora do formato`); }
}
async function modelosDisponiveis() {
try {
const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": GEMINI_KEY }, signal: AbortSignal.timeout(8000) });
const j = await r.json();
const ver = (n: string) => Number((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1]);
return (j.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes("generateContent"))
.map((m: any) => String(m.name).replace(/^models\//, ""))
.filter((n: string) => /flash/i.test(n) && !/(image|tts|audio|live|embedding|vision|exp|8b)/i.test(n) && !/preview/i.test(n))
.sort((a: string, b: string) => ver(b) - ver(a) || (/lite/.test(a) ? 1 : 0) - (/lite/.test(b) ? 1 : 0));
} catch { return []; }
}
const esgotado: Record<string, number> = {}; // modelo -> até quando evitar (cota estourada / sobrecarga)
let listaCache: { em: number; lista: string[] } = { em: 0, lista: [] };
const ANTHROPIC_KEY = env("ANTHROPIC_API_KEY");
const CLAUDE_MODELO = env("CLAUDE_MODEL") || "claude-haiku-5-5";
const GROQ_KEY = env("GROQ_API_KEY"), OPENROUTER_KEY = env("OPENROUTER_API_KEY");
const SISTEMA_JSON = "Você responde sempre em português do Brasil e APENAS com um objeto JSON válido, sem texto antes ou depois e sem cercas de código.";
const foraAte: Record<string, number> = {}; // provedor/modelo -> até quando evitar
function extraiJson(txt: string, quem: string) {
const limpo = String(txt || "").replace(/```(?:json)?/gi, "").replace(/^[\s\S]*?(\{)/, "$1").replace(/\}[^}]*$/, "}");
try { return JSON.parse(limpo); } catch { throw new Error(`${quem}: resposta fora do formato`); }
}
const msgErro = (e: any) => { const m = e instanceof Error ? e.message : String(e); return /abort|timed? ?out|TimeoutError/i.test(m) ? "tempo esgotado" : m; };
async function chamaClaude(prompt: string, ms = 50000, imgs: Img[] = []) {
let r: Response;
try {
r = await fetch("https://api.anthropic.com/v1/messages", {
method: "POST", signal: AbortSignal.timeout(ms),
headers: { "Content-Type": "application/json", "x-api-key": ANTHROPIC_KEY, "anthropic-version": "2023-06-01" },
body: JSON.stringify({ model: CLAUDE_MODELO, max_tokens: 4000, temperature: 0.6, system: SISTEMA_JSON,
messages: [{ role: "user", content: imgs.length ? [...imgs.map((i) => ({ type: "image", source: { type: "base64", media_type: i.mime, data: i.b64 } })), { type: "text", text: prompt }] : prompt }] }),
});
} catch (e) { throw new Error("claude: " + msgErro(e)); }
const j = await r.json().catch(() => ({}));
if (!r.ok) throw new Error(`claude: ${j?.error?.message || r.status}`);
return { modelo: CLAUDE_MODELO, ...extraiJson((j.content || []).map((c: any) => c.text || "").join(""), "claude") };
}
async function chamaCompat(nome: string, url: string, chave: string, modelo: string, prompt: string, ms: number, extra: any = {}, imgs: Img[] = []) {
const corpo: any = { model: modelo, temperature: 0.6, max_tokens: 4000, response_format: { type: "json_object" },
messages: [{ role: "system", content: SISTEMA_JSON }, { role: "user", content: imgs.length ? [{ type: "text", text: prompt }, ...imgs.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mime};base64,${i.b64}` } }))] : prompt }], ...extra };
for (let t = 0; t < 2; t++) {
let r: Response;
try {
r = await fetch(url, { method: "POST", signal: AbortSignal.timeout(ms),
headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json", ...(nome === "openrouter" ? { "HTTP-Referer": SITE_URL, "X-Title": "Radar" } : {}) },
body: JSON.stringify(corpo) });
} catch (e) { throw new Error(`${nome}:${modelo}: ${msgErro(e)}`); }
const j = await r.json().catch(() => ({}));
if (!r.ok) {
const m = j?.error?.message || String(r.status);
if (t === 0 && /response_format|json_object|json mode|reasoning|unsupported|not supported/i.test(m)) { delete corpo.response_format; delete corpo.reasoning_effort; continue; }
throw new Error(`${nome}:${modelo}: ${r.status === 429 ? "quota " : ""}${m}`);
}
return { modelo: `${nome}:${modelo}`, ...extraiJson(j?.choices?.[0]?.message?.content || "", nome) };
}
throw new Error(`${nome}:${modelo}: sem resposta`);
}
let livresCache = { em: 0, lista: [] as string[] };
async function modelosLivresOpenRouter() {
if (Date.now() - livresCache.em < 6 * 3600e3 && livresCache.lista.length) return livresCache.lista;
try {
const j = await (await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(8000) })).json();
const nota = (id: string) => (/deepseek/.test(id) ? 4 : /llama-3\.3-70b|llama-4/.test(id) ? 3 : /qwen|gemma|mistral/.test(id) ? 2 : 1);
const l = (j.data || []).filter((m: any) => /:free$/.test(m.id) && Number(m.pricing?.prompt || 1) === 0 && (m.context_length || 0) >= 16000)
.map((m: any) => m.id).sort((a: string, b: string) => nota(b) - nota(a));
livresCache = { em: Date.now(), lista: l.slice(0, 6) };
} catch { /* usa a lista antiga */ }
return livresCache.lista;
}
async function tentaGroq(prompt: string, ms: number) {
const lista = [...new Set([env("GROQ_MODEL"), "openai/gpt-oss-120b", "llama-3.3-70b-versatile"].filter(Boolean))] as string[];
let ultimo: any;
for (const m of lista) {
if (foraAte["groq:" + m] > Date.now()) continue;
try { return await chamaCompat("groq", "https://api.groq.com/openai/v1/chat/completions", GROQ_KEY, m, prompt, ms, /gpt-oss/.test(m) ? { reasoning_effort: "low" } : {}); }
catch (e) { ultimo = e; const s = String(e); foraAte["groq:" + m] = Date.now() + (/quota|rate|limit/i.test(s) ? 20 : 3) * 60e3; if (/tempo esgotado/.test(s)) break; }
}
throw ultimo || new Error("groq: sem modelo disponível");
}
async function tentaOpenRouter(prompt: string, ms: number) {
const livres = await modelosLivresOpenRouter();
const lista = [env("OPENROUTER_MODEL"), ...livres].filter(Boolean) as string[];
if (!lista.length) throw new Error("openrouter: nenhum modelo grátis encontrado");
return await chamaCompat("openrouter", "https://openrouter.ai/api/v1/chat/completions", OPENROUTER_KEY, lista[0], prompt, ms, lista.length > 1 ? { models: lista.slice(0, 3) } : {});
}
async function tentaGemini(prompt: string, leve: boolean, prazo: number, erros: string[], max: number, imgs: Img[] = []) {
if (!GEMINI_KEY) return null;
if (Date.now() - listaCache.em > 3600e3) listaCache = { em: Date.now(), lista: await modelosDisponiveis() };
const todos = listaCache.lista;
const cheios = todos.filter((n) => !/lite/i.test(n)).slice(0, 3), lites = todos.filter((n) => /lite/i.test(n)).slice(0, 3);
const base = [env("GEMINI_MODEL"), modeloBom, ...MODELOS.slice(1)].filter(Boolean);
const ordem = [...new Set(leve ? [...lites, ...base, ...cheios] : [...base, ...cheios, ...lites])].filter((m) => !(esgotado[m] > Date.now())).slice(0, max);
for (const m of ordem) {
for (const json of [true, false]) {
const resta = prazo - Date.now();
if (resta < 6000) return null;
try { const r = await chamaModelo(m, prompt, json, Math.min(45000, resta), imgs); if (!/lite/i.test(m)) modeloBom = m; return r; }
catch (e) {
const msg = String(e instanceof Error ? e.message : e);
erros.push(msg);
if (/quota|exceeded|rate limit|RESOURCE_EXHAUSTED|excedeu sua cota/i.test(msg)) esgotado[m] = Date.now() + 30 * 60e3;
else if (/high demand|overloaded|unavailable|503|tempo esgotado/i.test(msg)) esgotado[m] = Date.now() + 3 * 60e3;
if (!/formato/.test(msg)) break;
}
}
}
return null;
}
async function gemini(prompt: string, leve = false) {
const prazo = Date.now() + (leve ? 70000 : 90000);
const erros: string[] = [];
const outros = !!(GROQ_KEY || OPENROUTER_KEY);
const passos: (() => Promise<any>)[] = [];
const claude = async () => { if (!ANTHROPIC_KEY || foraAte.claude > Date.now()) return null; try { return await chamaClaude(prompt, Math.min(55000, prazo - Date.now())); } catch (e) { erros.push(String(e)); if (!/formato/.test(String(e))) foraAte.claude = Date.now() + 2 * 60e3; return null; } };
const gem = async () => tentaGemini(prompt, leve, prazo, erros, outros ? 3 : 4);
const groq = async () => { if (!GROQ_KEY) return null; try { return await tentaGroq(prompt, Math.min(40000, prazo - Date.now())); } catch (e) { erros.push(String(e)); return null; } };
const orouter = async () => { if (!OPENROUTER_KEY || foraAte.openrouter > Date.now()) return null; try { return await tentaOpenRouter(prompt, Math.min(50000, prazo - Date.now())); } catch (e) { erros.push(String(e)); if (/quota|429|limit/i.test(String(e))) foraAte.openrouter = Date.now() + 30 * 60e3; return null; } };
passos.push(...(leve ? [groq, gem, orouter, claude] : [claude, gem, groq, orouter]));
for (const p of passos) {
if (prazo - Date.now() < 6000) break;
const r = await p();
if (r && !r.erro) return r;
}
if (!ANTHROPIC_KEY && !GEMINI_KEY && !GROQ_KEY && !OPENROUTER_KEY) return { erro: "Nenhuma chave de IA configurada no Supabase." };
if (erros.length && erros.every((e) => /quota|exceeded|rate|limit|RESOURCE_EXHAUSTED|excedeu sua cota|429/i.test(e)))
return { erro: "As IAs gratuitas atingiram o limite por agora. Tente de novo mais tarde (os limites voltam ao longo do dia)." };
if (!erros.length || erros.some((e) => /tempo/.test(e))) return { erro: "A IA demorou demais para responder agora. Tente de novo em instantes." };
return { erro: "A IA está sobrecarregada agora. Tente de novo em alguns minutos. (" + corta(erros.slice(-2).join(" | "), 240) + ")" };
}

async function iaVisao(prompt: string, imgs: Img[] = [], leve = false) {
if (!imgs.length) return gemini(prompt, leve);
const prazo = Date.now() + 80000, erros: string[] = [];
if (ANTHROPIC_KEY && !(foraAte.claude > Date.now())) { try { return await chamaClaude(prompt, 55000, imgs); } catch (e) { erros.push(String(e)); } }
const g = await tentaGemini(prompt, leve, prazo, erros, 3, imgs);
if (g) return g;
if (GROQ_KEY && prazo - Date.now() > 10000) {
try { return await chamaCompat("groq", "https://api.groq.com/openai/v1/chat/completions", GROQ_KEY, env("GROQ_VISION_MODEL") || "meta-llama/llama-4-scout-17b-16e-instruct", prompt, Math.min(40000, prazo - Date.now()), {}, imgs.slice(0, 5)); }
catch (e) { erros.push(String(e)); }
}
console.error("visao", erros.join(" | ").slice(0, 500));
const t: any = await gemini(prompt + "\n(As imagens não puderam ser vistas agora; use só as informações de texto.)", leve);
return t.erro ? t : { ...t, sem_imagens: true };
}

function montaPrompt(loja: any, minhaIg: any, c: any, site: any, ig: any, mudancas: string[]) {
const igTxt = ig?.ok ? JSON.stringify({
seguidores: ig.seguidores, posts_por_semana: ig.posts_semana, engajamento_pct: ig.engajamento, formatos: ig.tipos, bio: ig.bio,
ultimos_posts: ig.posts.slice(0, 10).map((p: any) => ({ tipo: p.tipo, legenda: p.legenda, curtidas: p.curtidas, comentarios: p.comentarios, vezes_media: p.vezes_media, data: p.data?.slice(0, 10) })),
}) : "Instagram não disponível nesta leitura.";
const siteTxt = site?.ok ? JSON.stringify({
titulo: site.titulo, descricao: site.descricao, promocoes: site.promocoes, faixa_precos: site.faixa_precos, em_promocao: site.em_promocao,
produtos: site.produtos.slice(0, 15).map((p: any) => ({ nome: p.nome, preco: p.preco, de: p.de, desconto: p.desconto })),
texto: site.amostra?.slice(0, 2500),
}) : "Site não disponível nesta leitura.";
return `Você é um consultor de marketing para pequenos negócios no Brasil (lojas físicas e online de qualquer nicho). Português do Brasil, frases curtas, tom prático.

MINHA LOJA: ${lojaTxt(loja)}
${ADAPTA}
Sobre: ${loja?.descricao || "-"}
Meus números: ${minhaIg?.ok ? `${minhaIg.seguidores} seguidores, ${minhaIg.posts_semana} posts/semana, engajamento ${minhaIg.engajamento}%` : `${loja?.seguidores ?? "?"} seguidores (informado no cadastro)`}

CONCORRENTE: ${c.nome} (${c.instagram}${c.cidade ? ", " + c.cidade : ""})
INSTAGRAM DELA: ${igTxt}
SITE DELA: ${siteTxt}
MUDANÇAS DESDE A ÚLTIMA LEITURA: ${mudancas.length ? mudancas.join(" / ") : "nenhuma"}

Regras: use SOMENTE os dados acima. Não invente números, anúncios ou comentários. Se faltar dado, não afirme.
Responda APENAS com este JSON:
{
"resumo": "1 ou 2 frases sobre o momento da concorrente",
"fazendo": ["3 a 5 observações concretas (conteúdo, formatos que mais engajam, promoções, produtos, preços)"],
"precos": "frase comparando a faixa de preço dela com uma loja como a minha",
"mudancas": ["mudanças relevantes; lista VAZIA se não houver"],
"rebater": [{"titulo": "ação curta", "texto": "como fazer, 1 ou 2 frases, específico para a minha loja"}],
"ideia_post": {"formato": "Reels|Carrossel|Stories|Post", "titulo": "ideia de conteúdo", "porque": "por que funciona contra esta concorrente", "roteiro": ["0-3s: ...", "3-12s: ...", "12-24s: ...", "24-30s: ..."]},
"metas": [{"titulo": "meta para 90 dias", "valor": "número ou frase curta", "porque": "baseado nos dados"}],
"alerta": {"nivel": "baixo|medio|alto", "titulo": "manchete curta"}
}
"rebater": 3 ou 4 ações. "metas": 3 metas realistas.`;
}

async function verificar(c: any, manual = false) {
let { data: loja } = c.empresa_id ? await db.from("empresas").select("*").eq("id", c.empresa_id).maybeSingle() : { data: null } as any;
if (!loja) loja = (await db.from("empresas").select("*").eq("user_id", c.user_id).order("principal", { ascending: false }).limit(1).maybeSingle()).data;
const { data: ant } = await db.from("verificacoes").select("dados,feita_em").eq("concorrente_id", c.id)
.order("feita_em", { ascending: false }).limit(1).maybeSingle();
const [site, ig, minhaIg, ml] = await Promise.all([
c.site ? lerSite(c.site) : Promise.resolve({ ok: false, erro: "sem site cadastrado" } as any),
lerInstagram(c.instagram),
loja?.instagram ? lerInstagram(loja.instagram) : Promise.resolve({ ok: false } as any),
c.mercadolivre ? EX.lerMercadoLivre(c.mercadolivre) : Promise.resolve(null),
]);
const mudancas = compara(ant?.dados?.site, site);
const prSite = EX.mudouPrecos(ant?.dados?.site, site, "site"), prMl = EX.mudouPrecos(ant?.dados?.mercadolivre, ml, "mercadolivre");
mudancas.push(...EX.textosPrecos(prSite), ...EX.textosPrecos(prMl));
if (ig.ok && ant?.dados?.instagram?.ok) {
const dif = ig.seguidores - ant.dados.instagram.seguidores;
if (Math.abs(dif) >= Math.max(20, ant.dados.instagram.seguidores * 0.01)) mudancas.push(`${dif > 0 ? "Ganhou" : "Perdeu"} ${Math.abs(dif)} seguidores desde a última leitura`);
const antigos = new Set((ant.dados.instagram.posts || []).map((p: any) => p.link));
const novos = ig.posts.filter((p: any) => !antigos.has(p.link)).length;
if (novos) mudancas.push(`${novos} post(s) novo(s) no Instagram`);
}
const temDado = site.ok || ig.ok || !!(ml as any)?.ok;
const igAss = ig.ok ? ig.posts.map((p: any) => p.link + p.curtidas).join("|") : "";
const assinatura = await hash(((site as any).assinatura || "") + igAss);
const mesmaCoisa = ant?.dados?.assinatura === assinatura && ant?.dados?.ia && !ant.dados.ia.erro;
const iaAnt = ant?.dados?.ia && !ant.dados.ia.erro ? ant.dados.ia : null;
const iaEm = ant?.dados?.ia_em || ant?.feita_em || 0;
const semNovidade = !manual && iaAnt && mudancas.length === 0 && Date.now() - Date.parse(iaEm) < 48 * 3600e3;
const reusa = !!(temDado && (mesmaCoisa || semNovidade));
const ia = !temDado ? { erro: "sem_dados" }
: reusa ? { ...iaAnt, reaproveitado: true }
: await gemini(montaPrompt(loja, minhaIg, c, site, ig, mudancas), true);
const ia_em = reusa ? iaEm : new Date().toISOString();
const { amostra: _a, ...siteSalvo } = site as any;
const precos = { quedas: [...prSite.quedas.map((x: any) => ({ ...x, origem: "site" })), ...prMl.quedas.map((x: any) => ({ ...x, origem: "mercadolivre" }))].slice(0, 8),
altas: [...prSite.altas.map((x: any) => ({ ...x, origem: "site" })), ...prMl.altas.map((x: any) => ({ ...x, origem: "mercadolivre" }))].slice(0, 6), em: new Date().toISOString() };
const dados = { versao: 6, site: siteSalvo, instagram: ig, minha_loja: minhaIg, mercadolivre: ml, precos, anuncios: { biblioteca: bibliotecaAnuncios(c) }, mudancas, ia, ia_em, assinatura };
const agora = new Date().toISOString();
await db.from("verificacoes").insert({ concorrente_id: c.id, user_id: c.user_id, feita_em: agora, dados });
await db.from("concorrentes").update({ ultima_verificacao: agora }).eq("id", c.id);
const { data: velhas } = await db.from("verificacoes").select("id,feita_em").eq("concorrente_id", c.id)
.order("feita_em", { ascending: false }).range(40, 2000);
if (velhas?.length) {
const dias = new Set<string>(), apagar: string[] = [];
const limite = Date.now() - 120 * 86400e3;
for (const v of velhas) {
const dia = String(v.feita_em).slice(0, 10);
if (Date.parse(v.feita_em) < limite || dias.has(dia)) apagar.push(v.id); else dias.add(dia);
}
for (let i = 0; i < apagar.length; i += 100) await db.from("verificacoes").delete().in("id", apagar.slice(i, i + 100));
}
if (ig.ok) {
const virais = ig.posts.filter((p: any) => (p.vezes_media || 0) >= 2 && p.link);
if (virais.length) await db.from("analises").upsert(virais.map((p: any) => ({
user_id: c.user_id, empresa_id: loja?.id || c.empresa_id, tipo: "swipe", chave: p.link,
dados: { ...p, concorrente: c.nome, concorrente_id: c.id, usuario: ig.usuario, seguidores: ig.seguidores },
})), { onConflict: "empresa_id,tipo,chave" });
}
const alertas: any[] = [];
const base = { user_id: c.user_id, empresa_id: loja?.id || c.empresa_id, concorrente_id: c.id };
if ((minhaIg as any)?.ok) {
const cinco = Date.now() - 5 * 86400e3;
(minhaIg as any).posts.filter((p: any) => (p.vezes_media || 0) >= 2 && Date.parse(p.data) > cinco && p.link).slice(0, 2).forEach((p: any) =>
alertas.push({ user_id: c.user_id, empresa_id: loja?.id || c.empresa_id, tipo: "turbinar", chave: "turb:" + p.link,
titulo: `Seu ${String(p.tipo || "post").toLowerCase()} está com ${String(p.vezes_media).replace(".", ",")}x a sua média: vale impulsionar`,
texto: corta(p.legenda || "", 200), link: p.link }));
}
if (ig.ok) {
const dois = Date.now() - 3 * 86400e3;
ig.posts.filter((p: any) => (p.vezes_media || 0) >= 3 && Date.parse(p.data) > dois).forEach((p: any) =>
alertas.push({ ...base, tipo: "viral", chave: p.link, titulo: `${c.nome} viralizou: ${p.tipo} com ${String(p.vezes_media).replace(".", ",")}x a média`, texto: corta(p.legenda || "", 200), link: p.link }));
if (ant?.dados?.instagram?.ok) {
const dif = ig.seguidores - ant.dados.instagram.seguidores;
if (dif >= Math.max(100, ant.dados.instagram.seguidores * 0.03))
alertas.push({ ...base, tipo: "seguidores", chave: c.id + ":" + hoje(), titulo: `${c.nome} ganhou ${dif} seguidores desde a última leitura`, texto: "Vale olhar o que ela postou ou anunciou.", link: `https://instagram.com/${ig.usuario}` });
}
}
if (site.ok && ant?.dados?.site?.ok) {
const velhas = new Set(ant.dados.site.promocoes || []);
(site as any).promocoes.filter((x: string) => !velhas.has(x)).slice(0, 2).forEach((x: string) =>
alertas.push({ ...base, tipo: "promocao", chave: c.id + ":" + x.slice(0, 80), titulo: `${c.nome} lançou promoção`, texto: x, link: (site as any).url }));
}
for (const q of precos.quedas.slice(0, 2)) alertas.push({ ...base, tipo: "preco", chave: c.id + ":" + (q.link || q.nome).slice(0, 120) + ":" + q.para,
titulo: `${c.nome} baixou o preço${q.origem === "mercadolivre" ? " no Mercado Livre" : ""}: ${corta(q.nome, 60)}`,
texto: `De R$ ${q.de.toFixed(2).replace(".", ",")} para R$ ${q.para.toFixed(2).replace(".", ",")} (${q.pct}%)`, link: q.link || "" });
if (alertas.length) await db.from("alertas").upsert(alertas, { onConflict: "user_id,tipo,chave", ignoreDuplicates: true });
return { id: c.id, nome: c.nome, site_ok: site.ok, ig_ok: ig.ok, ia_ok: !(ia as any).erro, feita_em: agora, dados };
}


const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
async function contexto(emp: any) {
const loja = emp;
const meuP = loja?.instagram ? lerInstagram(loja.instagram, 36) : Promise.resolve({ ok: false } as any);
const { data: cs } = await db.from("concorrentes").select("id,nome,instagram,cidade").eq("empresa_id", emp.id).eq("pausada", false).order("criado_em").limit(12);
const ultimas = await Promise.all((cs || []).map((c: any) => db.from("verificacoes").select("dados,feita_em").eq("concorrente_id", c.id).order("feita_em", { ascending: false }).limit(1).maybeSingle()));
const conc: any[] = [];
for (const [k, c] of (cs || []).entries()) {
const v = ultimas[k].data;
const ig = v?.dados?.instagram, site = v?.dados?.site;
conc.push({
nome: c.nome, instagram: c.instagram,
seguidores: ig?.ok ? ig.seguidores : null, engajamento: ig?.ok ? ig.engajamento : null, posts_semana: ig?.ok ? ig.posts_semana : null,
ritmo: ig?.ok ? (ig.ritmo || ritmo(ig.posts || [])) : null,
top_posts: ig?.ok ? [...(ig.posts || [])].sort((a: any, b: any) => (b.vezes_media || 0) - (a.vezes_media || 0)).slice(0, 4)
.map((p: any) => ({ tipo: p.tipo, legenda: corta(p.legenda || "", 220), vezes_media: p.vezes_media, data: p.data?.slice(0, 10) })) : [],
posts_recentes: ig?.ok ? (ig.posts || []).slice(0, 24).map((p: any) => ({ data: p.data?.slice(0, 10), legenda: corta(p.legenda || "", 120) })) : [],
promocoes: site?.ok ? site.promocoes : [], preco_tipico: site?.ok ? site.faixa_precos?.mediana : null,
resumo_ia: v?.dados?.ia?.resumo || null,
});
}
const meu: any = await meuP;
return { loja, conc, meu };
}
const modoTxt = (m: string) => ({ fisica: "loja física", online: "loja online", ambas: "loja física e online" } as any)[m] || "modalidade não informada";
const lojaTxt = (l: any) => `${l?.nome_fantasia || "-"} | nicho: ${l?.segmento || "-"} | ${modoTxt(l?.modalidade)} | ${l?.cidade || "-"} | Instagram ${l?.instagram || "-"} | sobre: ${l?.descricao || "-"}`;
const ADAPTA = "Adapte tudo ao nicho e à modalidade da loja: loja física pede ações locais (vitrine, Google Maps, WhatsApp, eventos no bairro, retirada); loja online pede frete, anúncios, prova social e conversão no site; restaurantes e serviços pedem agendamento, delivery e bastidores.";
const meuTxt = (m: any) => m?.ok ? JSON.stringify({ seguidores: m.seguidores, posts_semana: m.posts_semana, engajamento_pct: m.engajamento, ultimo_post_dias: m.ultimo_post_dias,
ritmo: m.ritmo, bio: m.bio, posts: m.posts.slice(0, 20).map((p: any) => ({ tipo: p.tipo, legenda: corta(p.legenda || "", 160), curtidas: p.curtidas, comentarios: p.comentarios, vezes_media: p.vezes_media, data: p.data?.slice(0, 10) })) })
: "Instagram da loja não disponível (conta pessoal ou não informada).";
const salva = (emp: any, tipo: string, chave: string, dados: any) =>
db.from("analises").upsert({ user_id: emp.user_id, empresa_id: emp.id, tipo, chave, dados, criado_em: new Date().toISOString() }, { onConflict: "empresa_id,tipo,chave" });

async function analisarPerfil(emp: any) {
const { loja, conc, meu } = await contexto(emp);
if (!meu.ok) return { erro: meu.erro === "instagram_nao_conectado" ? "O Instagram ainda não foi conectado ao Radar." : "Não conseguimos ler o Instagram da sua loja. Ele precisa ser uma conta Comercial ou de Criador. Confira o @ em Minha loja." };
const ia = await gemini(`Você é um estrategista de Instagram para pequenos negócios no Brasil (qualquer nicho, físico ou online). ${ADAPTA} Português do Brasil, direto e prático.
MINHA LOJA: ${lojaTxt(loja)}
MEU INSTAGRAM (dados reais): ${meuTxt(meu)}
CONCORRENTES (dados reais): ${JSON.stringify(conc.map((c) => ({ nome: c.nome, seguidores: c.seguidores, engajamento: c.engajamento, posts_semana: c.posts_semana, top_posts: c.top_posts })))}
Use só esses dados. Não invente números.
Responda APENAS com este JSON:
{"nota": 0-10, "diagnostico": "2 frases", "fortes": ["3 pontos fortes"], "fracos": ["3 pontos a melhorar"],
"acoes": [{"titulo": "ação", "texto": "como fazer em 1-2 frases"}], "frequencia_ideal": "ex.: 4 posts e 10 stories por semana",
"melhor_dia_horario": "frase usando o ritmo real", "bio_sugerida": "bio de até 150 caracteres", "comparacao": "1 frase comparando com as concorrentes"}
"acoes": 5 ações.`);
const dados = { ...ia, meu: { ...meu, posts: meu.posts.slice(0, 36) }, gerado_em: new Date().toISOString() };
await salva(emp, "perfil", "atual", dados);
return dados;
}

async function gerarCalendario(emp: any, datas: any[]) {
const { loja, conc, meu } = await contexto(emp);
const nicho: Record<string, { posts: number; soma: number }> = {};
conc.forEach((c) => (c.ritmo?.dias || []).forEach((d: any) => { nicho[d.dia] = nicho[d.dia] || { posts: 0, soma: 0 }; nicho[d.dia].posts += d.posts; nicho[d.dia].soma += d.media * d.posts; }));
const diasNicho = Object.entries(nicho).map(([dia, v]) => ({ dia, posts: v.posts, media: v.posts ? Math.round(v.soma / v.posts) : 0 }));
const ia = await gemini(`Você é social media de pequenos negócios no Brasil (qualquer nicho, físico ou online). ${ADAPTA} Monte o calendário de postagens da PRÓXIMA SEMANA (segunda a sábado) para a minha loja.
MINHA LOJA: ${lojaTxt(loja)}
MEU INSTAGRAM: ${meuTxt(meu)}
DIAS QUE MAIS ENGAJAM NO NICHO (concorrentes, dados reais): ${JSON.stringify(diasNicho)}
O QUE DEU CERTO NAS CONCORRENTES: ${JSON.stringify(conc.map((c) => ({ nome: c.nome, top_posts: c.top_posts, promocoes: c.promocoes })))}
DATAS COMERCIAIS PRÓXIMAS: ${JSON.stringify(datas || [])}
Hoje é ${hoje()}. Use os dados reais para escolher dia, horário e formato.
Responda APENAS com este JSON:
{"semana": [{"dia": "Segunda", "horario": "19:00", "formato": "Reels|Carrossel|Stories|Post", "tema": "título curto", "ideia": "o que mostrar, 1-2 frases", "legenda": "legenda pronta curta com CTA", "porque": "baseado em qual dado"}],
"stories_diarios": "sugestão de rotina de stories", "observacao": "1 frase sobre a estratégia da semana"}
"semana": exatamente 6 itens, de Segunda a Sábado.`);
const dados = { ...ia, nicho: diasNicho, meu_ritmo: meu.ok ? meu.ritmo : null, gerado_em: new Date().toISOString() };
await salva(emp, "calendario", "atual", dados);
return dados;
}

async function reescreverLegenda(emp: any, legenda: string, concorrente: string, tipo: string) {
const loja = emp;
return await gemini(`Você é copywriter de Instagram para pequenos negócios no Brasil. ${ADAPTA}
Esta legenda de ${concorrente || "uma concorrente"} (post em ${tipo || "formato não informado"}) teve muito mais engajamento que a média dela:
"""${String(legenda || "").slice(0, 1500)}"""
MINHA LOJA: ${lojaTxt(loja)}
Tarefa: explique o gancho que funcionou e escreva 2 legendas ORIGINAIS para a minha loja usando a mesma estratégia, sem copiar frases, no tom da minha marca.
Responda APENAS com este JSON:
{"gancho": "qual gancho/estrutura fez sucesso", "por_que_funcionou": "1-2 frases",
"versoes": [{"titulo": "nome da abordagem", "legenda": "legenda completa com emojis moderados e CTA", "formato": "Reels|Carrossel|Post|Stories", "ideia_visual": "o que mostrar"}],
"hashtags": ["5 a 8 hashtags relevantes"]}`);
}

async function gerarCampanha(emp: any, data: any) {
const { loja, conc } = await contexto(emp);
const ia = await gemini(`Você é estrategista de varejo e marketing local no Brasil (qualquer nicho, físico ou online). ${ADAPTA} Monte uma campanha para a data comercial abaixo.
DATA: ${data?.nome} em ${data?.data} (faltam ${data?.faltam} dias). Hoje é ${hoje()}.
MINHA LOJA: ${lojaTxt(loja)}
CONCORRENTES (dados reais: posts recentes, o que mais engajou, promoções no site): ${JSON.stringify(conc.map((c) => ({ nome: c.nome, top_posts: c.top_posts, posts_recentes: c.posts_recentes.slice(0, 12), promocoes: c.promocoes, preco_tipico: c.preco_tipico })))}
Se algum post das concorrentes falar desta data, use como referência do que elas costumam fazer. Não invente dados das concorrentes.
Responda APENAS com este JSON:
{"nome_campanha": "nome criativo", "conceito": "2 frases", "o_que_concorrentes_fazem": "o que os dados mostram (ou 'sem dados desta data')",
"cronograma": [{"quando": "ex.: 15 dias antes", "acao": "o que fazer", "formato": "Reels|Carrossel|Stories|Post|Anúncio|WhatsApp"}],
"ofertas": ["3 ideias de oferta que protegem a margem"], "criativos": [{"formato": "Reels|Carrossel|Stories", "ideia": "o que gravar/criar"}],
"legenda_principal": "legenda pronta", "anuncio": {"publico": "sugestão de público", "verba_sugerida": "faixa em R$ por dia", "texto": "texto do anúncio"}}
"cronograma": 5 a 7 passos. "criativos": 4 ideias.`);
const dados = { ...ia, data, gerado_em: new Date().toISOString() };
await salva(emp, "campanha", String(data?.id || data?.data || "data"), dados);
return dados;
}

async function lerTermo(t: any) {
const tag = String(t.termo || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9_]/g, "");
if (!tag) return { erro: "termo inválido" };
if (!IG_TOKEN || !IG_USER_ID) return { erro: "instagram_nao_conectado" };
let id = t.hashtag_id;
if (!id) {
const r = await fetch(`${GRAPH}/ig_hashtag_search?user_id=${IG_USER_ID}&q=${encodeURIComponent(tag)}&access_token=${IG_TOKEN}`);
const j = await r.json();
if (!r.ok) return { erro: j?.error?.message || "erro na busca", tag };
id = j?.data?.[0]?.id;
if (!id) return { erro: "hashtag não encontrada", tag };
}
const campos = "id,caption,media_type,like_count,comments_count,timestamp,permalink";
const r2 = await fetch(`${GRAPH}/${id}/recent_media?user_id=${IG_USER_ID}&fields=${campos}&limit=50&access_token=${IG_TOKEN}`);
const j2 = await r2.json();
if (!r2.ok) return { erro: j2?.error?.message || "erro ao ler posts", tag, hashtag_id: id };
const posts = j2.data || [];
const r3 = await fetch(`${GRAPH}/${id}/top_media?user_id=${IG_USER_ID}&fields=${campos}&limit=6&access_token=${IG_TOKEN}`);
const j3 = r3.ok ? await r3.json() : { data: [] };
const inter = posts.map((p: any) => (p.like_count || 0) + (p.comments_count || 0));
return {
tag, hashtag_id: id,
leitura: { em: new Date().toISOString(), posts_24h: posts.length, media_interacoes: inter.length ? Math.round(inter.reduce((a: number, b: number) => a + b, 0) / inter.length) : 0 },
top: (j3.data || []).slice(0, 6).map((p: any) => ({ legenda: corta((p.caption || "").replace(/\s+/g, " "), 160), link: p.permalink, curtidas: p.like_count ?? null, comentarios: p.comments_count ?? 0, data: p.timestamp })),
};
}
async function atualizarTermo(t: any) {
const r: any = await lerTermo(t);
const hist = Array.isArray(t.historico) ? t.historico : [];
if (r.leitura) {
const ant = hist.slice(-8).map((h: any) => h.posts_24h).filter((n: any) => typeof n === "number");
const base = ant.length ? ant.reduce((a: number, b: number) => a + b, 0) / ant.length : 0;
r.leitura.alta = base > 0 && r.leitura.posts_24h >= base * 1.6 && r.leitura.posts_24h >= 10;
r.leitura.variacao = base ? Math.round((r.leitura.posts_24h / base - 1) * 100) : null;
r.leitura.top = r.top;
hist.push(r.leitura);
if (r.leitura.alta) await db.from("alertas").upsert({ user_id: t.user_id, empresa_id: t.empresa_id, tipo: "tendencia", chave: t.id + ":" + hoje(),
titulo: `#${t.termo} está em alta (+${r.leitura.variacao}%)`, texto: `${r.leitura.posts_24h} posts nas últimas 24 horas.`, link: (r.top || [])[0]?.link || null },
{ onConflict: "user_id,tipo,chave", ignoreDuplicates: true });
} else {
hist.push({ em: new Date().toISOString(), erro: r.erro });
}
await db.from("termos").update({ hashtag_id: r.hashtag_id || t.hashtag_id || null, historico: hist.slice(-60), ultima_leitura: new Date().toISOString() }).eq("id", t.id);
return { ...r, historico: hist.slice(-60) };
}

const cachePlano: Record<string, { em: number; p: any }> = {};
async function planoDe(uid: string) {
const c = cachePlano[uid];
if (c && Date.now() - c.em < 60e3) return c.p;
const { data } = await db.rpc("meu_plano", { uid });
const p = (Array.isArray(data) ? data[0] : data) || { id: "gratis", max_lojas: 1, max_concorrentes: 2, max_termos: 0, intervalo_horas: 24, ia_mes: 5, recursos: [] };
cachePlano[uid] = { em: Date.now(), p };
return p;
}
const tem = (p: any, r: string) => (p?.recursos || []).includes(r);
// balde: conta pedidos por minuto ou por dia, de uma vez só no banco (sem brecha de pedidos simultâneos)
async function balde(uid: string, chave: string, lim: number) {
const { data, error } = await db.rpc("gasta_balde", { uid, chave_ref: chave, lim });
return error ? true : !!data;
}
const minutoAtual = () => new Date().toISOString().slice(0, 16);
const mesAtual = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 7);
async function usoIA(uid: string) {
const { data } = await db.from("uso_ia").select("total").eq("user_id", uid).eq("mes", mesAtual()).maybeSingle();
return data?.total || 0;
}
async function gastaIA(uid: string, p: any) {
const { data: t, error } = await db.rpc("gasta_ia", { uid, mes_ref: mesAtual(), lim: p.ia_mes });
if (!error) return t == null ? { erro: `Você usou os ${p.ia_mes} usos de IA do plano ${p.nome} neste mês. Faça upgrade em Planos para continuar.`, limite: true } : null;
const usado = await usoIA(uid);
if (usado >= p.ia_mes) return { erro: `Você usou os ${p.ia_mes} usos de IA do plano ${p.nome} neste mês. Faça upgrade em Planos para continuar.`, limite: true };
await db.from("uso_ia").upsert({ user_id: uid, mes: mesAtual(), total: usado + 1 }, { onConflict: "user_id,mes" });
return null;
}
const PRECISA: Record<string, string> = { perfil: "perfil", calendario: "calendario", campanha: "campanhas", reescrever: "inspiracoes", gerar: "gerador", indice: "indice",
ajustar: "gerador", voz: "gerador", produtos: "gerador", imagem: "gerador", marca: "gerador", briefing: "gerador", carrossel: "gerador", pagina: "gerador", imagem_ia: "gerador", turbinar: "gerador", google: "avaliacoes", responder: "avaliacoes",
gbp_link: "avaliacoes", gbp_conectar: "avaliacoes", gbp_escolher: "avaliacoes", gbp_painel: "avaliacoes", gbp_atualizar: "avaliacoes", gbp_responder: "avaliacoes" };
const NOME_REC: Record<string, string> = { perfil: "Meu perfil", calendario: "Calendário", campanhas: "Campanhas", inspiracoes: "Inspirações", gerador: "Criar com IA", indice: "Índice do nicho", aprovacao: "Aprovação do cliente", avaliacoes: "Avaliações do Google", whatsapp: "Alertas no WhatsApp", resumo_diario: "Resumo do dia" };

async function indiceNicho(emp: any) {
const { data: lojas } = await db.from("empresas").select("id").eq("segmento", emp.segmento).limit(400);
const ids = (lojas || []).map((l: any) => l.id);
const { data: cs } = ids.length ? await db.from("concorrentes").select("id").in("empresa_id", ids).limit(1500) : { data: [] } as any;
const vistos = new Set<string>(), valores: any[] = [];
for (const c of (cs || []).slice(0, 300)) {
const { data: v } = await db.from("verificacoes").select("dados->instagram").eq("concorrente_id", c.id).order("feita_em", { ascending: false }).limit(1).maybeSingle();
const ig = (v as any)?.instagram;
if (ig?.ok && !vistos.has(ig.usuario)) { vistos.add(ig.usuario); valores.push(ig); }
}
const med = (arr: number[]) => { const a = arr.filter((x) => x >= 0).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null; };
const formatos: Record<string, number> = {};
valores.forEach((ig) => (ig.ritmo?.formatos || []).forEach((f: any) => { formatos[f.formato] = (formatos[f.formato] || 0) + f.posts; }));
const meu = emp.instagram ? await lerInstagram(emp.instagram, 24) : { ok: false } as any;
let cidade: any = null;
try {
const { data: dono } = await db.from("perfis").select("uf").eq("id", emp.user_id).maybeSingle();
const cid = await EX.cidadeIBGE(emp.cidade || "", dono?.uf || "");
if (cid) {
const nomeCid = String(cid.nome).replace(/[%_]/g, "");
const { data: cc } = ids.length ? await db.from("concorrentes").select("instagram").in("empresa_id", ids).ilike("cidade", `%${nomeCid}%`).limit(1000) : { data: [] } as any;
cidade = { nome: cid.nome, uf: cid.uf, populacao: cid.populacao, ano: cid.ano, lojas_ramo: new Set((cc || []).map((x: any) => String(x.instagram || "").toLowerCase())).size };
}
} catch (_) { cidade = null; }
return { cidade,
nicho: emp.segmento, perfis: valores.length,
engajamento: med(valores.map((x) => x.engajamento)), posts_semana: med(valores.map((x) => x.posts_semana)),
seguidores: med(valores.map((x) => x.seguidores)), formatos,
meu: meu.ok ? { engajamento: meu.engajamento, posts_semana: meu.posts_semana, seguidores: meu.seguidores } : null,
suficiente: valores.length >= 5, gerado_em: new Date().toISOString(),
};
}

const b64 = (s: string) => { const b = new TextEncoder().encode(s); let t = ""; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(t); };
async function smtpEnvia(para: string, assunto: string, html: string) {
const conn = await Deno.connectTls({ hostname: env("SMTP_HOST") || "smtp.gmail.com", port: Number(env("SMTP_PORT") || 465) });
const dec = new TextDecoder(), enc = new TextEncoder(), buf = new Uint8Array(8192);
const ler = async () => {
let s = "";
for (let i = 0; i < 50; i++) {
const n = await conn.read(buf); if (n === null) break;
s += dec.decode(buf.subarray(0, n));
const linhas = s.split(/\r?\n/).filter(Boolean);
if (linhas.length && /^\d{3} /.test(linhas[linhas.length - 1])) break;
}
return s;
};
const cmd = async (c: string, esperado: string) => {
await conn.write(enc.encode(c + "\r\n"));
const r = await ler();
if (!r.startsWith(esperado) && !r.split(/\r?\n/).some((l) => l.startsWith(esperado + " "))) throw new Error("SMTP: " + r.slice(0, 200));
return r;
};
try {
await ler();
await cmd("EHLO radar", "250");
await cmd("AUTH LOGIN", "334");
await cmd(btoa(SMTP_USER), "334");
await cmd(btoa(SMTP_PASS), "235");
await cmd(`MAIL FROM:<${SMTP_USER}>`, "250");
await cmd(`RCPT TO:<${para}>`, "250");
await cmd("DATA", "354");
const corpo = b64(html).replace(/.{1,76}/g, "$&\r\n");
const msg = [`From: =?UTF-8?B?${b64("Radar")}?= <${SMTP_USER}>`, `To: <${para}>`, `Subject: =?UTF-8?B?${b64(assunto)}?=`, `Date: ${new Date().toUTCString()}`,
"MIME-Version: 1.0", "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", corpo].join("\r\n");
await conn.write(enc.encode(msg + "\r\n.\r\n"));
const r = await ler(); if (!r.startsWith("250")) throw new Error("SMTP: " + r.slice(0, 200));
await conn.write(enc.encode("QUIT\r\n"));
return true;
} finally { try { conn.close(); } catch { /* ok */ } }
}
async function enviaEmail(para: string, assunto: string, html: string) {
if (!para) return false;
try {
if (env("RESEND_API_KEY")) {
const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
body: JSON.stringify({ from: env("EMAIL_FROM") || "Radar <onboarding@resend.dev>", to: [para], subject: assunto, html }) });
return r.ok;
}
if (!SMTP_USER || !SMTP_PASS) return false;
return await smtpEnvia(para, assunto, html);
} catch (e) { console.error("email", e); return false; }
}
const esc = (s: any) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as any)[c]);
const moldura = (titulo: string, corpo: string) => `<!doctype html><html><body style="margin:0;background:#F4F1F7;font-family:Inter,Segoe UI,Roboto,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#17151F;padding:18px 28px"><img src="${SITE_URL}icons/email-logo.png" width="132" height="36" alt="Radar" style="display:block;border:0"></td></tr>
<tr><td style="height:4px;background:#D62976;background-image:linear-gradient(90deg,#E0457F,#9B3FD0)"></td></tr>
<tr><td style="padding:24px 28px 6px"><h1 style="font-size:21px;margin:0;color:#17151F">${titulo}</h1></td></tr>
<tr><td style="padding:8px 28px 26px;font-size:14.5px;line-height:1.55;color:#3B3848">${corpo}
<p style="margin-top:22px"><a href="${SITE_URL}app.html" style="background:#17151F;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:12px;display:inline-block">Abrir o Radar</a></p></td></tr>
</table><p style="font-size:11px;color:#8A8599;margin-top:14px">Radar de Concorrência · Você recebe este e-mail porque tem conta no Radar. Para mudar os avisos, abra Minha conta → Avisos.</p></td></tr></table></body></html>`;

// ---------- Etapa 17: sugestão de concorrentes e resumo do dia ----------
const igDoSite = (html: string) => {
const ruins = new Set(["p", "reel", "reels", "explore", "accounts", "stories", "tv", "about", "developer", "legal", "direct", "sharer", "share"]);
for (const m of html.matchAll(/instagram\.com\/([A-Za-z0-9_.]{2,30})/gi)) {
const u = m[1].replace(/\.+$/, "").toLowerCase();
if (!ruins.has(u)) return u;
}
return "";
};
const soNumeros = (s: string) => String(s || "").replace(/\D/g, "");

async function sugerirConcorrentes(emp: any) {
const seg = String(emp.segmento || "").trim();
const cidade = String(emp.cidade || "").trim();
if (!seg) return { erro: "Informe o nicho da loja em Minha conta para receber sugestões." };
const { data: ja } = await db.from("concorrentes").select("instagram").eq("empresa_id", emp.id);
const fora = new Set((ja || []).map((c: any) => String(c.instagram || "").replace(/^@/, "").toLowerCase()));
fora.add(String(emp.instagram || "").replace(/^@/, "").toLowerCase());
const cands: any[] = [];
let fonte = "ia";
// 1) Google Maps: lojas do mesmo nicho na cidade, com site
const lugares: any[] = await CR.buscarLugares(`${seg} em ${cidade || "Brasil"}`, 15).catch(() => []);
if (lugares.length) {
fonte = "google";
const comSite = lugares.filter((l) => l.site).slice(0, 10);
await Promise.all(comSite.map(async (l) => {
try { const r = await baixa(l.site, 8000); if (r.ok) l.instagram = igDoSite(r.txt.slice(0, 600000)); } catch { /* site fora do ar */ }
}));
lugares.forEach((l) => { if (l.instagram) cands.push(l); });
}
// 2) IA completa a lista quando o Google não achou o bastante
if (cands.length < 4) {
const r: any = await gemini(`Liste até 10 lojas reais e conhecidas do nicho "${seg}"${cidade ? ` na cidade ${cidade}` : " no Brasil"} que têm perfil comercial no Instagram.
Responda APENAS com este JSON: {"lojas": [{"nome": "nome da loja", "instagram": "usuario_sem_arroba"}]}`, true);
for (const x of (r && !r.erro && Array.isArray(r.lojas) ? r.lojas : [])) {
const u = String(x.instagram || "").replace(/^@/, "").replace(/.*instagram\.com\//i, "").replace(/[/?#].*$/, "").trim().toLowerCase();
if (/^[a-z0-9_.]{2,30}$/.test(u) && !cands.some((c) => c.instagram === u)) cands.push({ nome: String(x.nome || u).slice(0, 80), instagram: u, fonte: "ia" });
}
}
// 3) Confere no Instagram: só entra perfil comercial que existe de verdade
const unicos = cands.filter((c, i, a) => c.instagram && !fora.has(c.instagram) && a.findIndex((y) => y.instagram === c.instagram) === i).slice(0, 12);
const ok: any[] = [];
for (let i = 0; i < unicos.length; i += 4) {
await Promise.all(unicos.slice(i, i + 4).map(async (c) => {
const ig: any = await lerInstagram(c.instagram, 6);
if (!ig.ok) return;
ok.push({
nome: corta(c.nome || ig.nome || ig.usuario, 60), instagram: "@" + ig.usuario, site: c.site || ig.site || "",
cidade: cidade, endereco: c.endereco || "", nota: c.nota ?? null, avaliacoes: c.avaliacoes ?? null,
seguidores: ig.seguidores, posts_semana: ig.posts_semana, foto: ig.foto || "", bio: corta(ig.bio || "", 140),
});
}));
}
ok.sort((a, b) => (b.seguidores || 0) - (a.seguidores || 0));
return { sugestoes: ok.slice(0, 8), fonte, nicho: seg, cidade };
}

// melhor faixa de horário e melhor dia, somando as concorrentes
function melhorHorario(verifs: any[], diaSemana: number) {
const faixas: Record<string, { n: number; s: number }> = {};
let dias: Record<string, { n: number; s: number }> = {};
for (const v of verifs) {
const ig = v?.dados?.instagram;
if (!ig?.ok) continue;
for (const f of ig.ritmo?.faixas || []) { if (!f.posts) continue; const o = faixas[f.faixa] || (faixas[f.faixa] = { n: 0, s: 0 }); o.n += f.posts; o.s += f.media * f.posts; }
for (const d of ig.ritmo?.dias || []) { if (!d.posts) continue; const o = dias[d.dia] || (dias[d.dia] = { n: 0, s: 0 }); o.n += d.posts; o.s += d.media * d.posts; }
}
const melhor = (o: Record<string, { n: number; s: number }>) => Object.entries(o).filter(([, v]) => v.n >= 2).sort((a, b) => b[1].s / b[1].n - a[1].s / a[1].n)[0]?.[0] || "";
const hojeNome = DIAS[diaSemana];
const dHoje = dias[hojeNome];
return { faixa: melhor(faixas), dia: melhor(dias), hojeBom: !!(dHoje && melhor(dias) === hojeNome) };
}

async function resumoDaLoja(uid: string, emp: any, horas: number, diaSemana: number) {
const desde = new Date(Date.now() - horas * 3600e3).toISOString();
const [{ data: al }, { data: cs }] = await Promise.all([
db.from("alertas").select("titulo,tipo,criado_em").eq("user_id", uid).eq("empresa_id", emp.id).gte("criado_em", desde).order("criado_em", { ascending: false }).limit(20),
db.from("concorrentes").select("id").eq("empresa_id", emp.id).eq("pausada", false).limit(15),
]);
const ids = (cs || []).map((c: any) => c.id);
const { data: vs } = ids.length ? await db.from("verificacoes").select("concorrente_id,feita_em,dados").in("concorrente_id", ids).order("feita_em", { ascending: false }).limit(ids.length * 2) : { data: [] } as any;
const ult: any[] = [];
const vistos = new Set<string>();
for (const v of vs || []) if (!vistos.has(v.concorrente_id)) { vistos.add(v.concorrente_id); ult.push(v); }
const h = melhorHorario(ult, diaSemana);
let sugestao = "";
for (const v of ult) { const r = v?.dados?.ia?.rebater?.[0]; if (r?.titulo) { sugestao = r.titulo + (r.texto ? ": " + corta(String(r.texto), 140) : ""); break; } }
return { loja: emp.nome_fantasia, novidades: (al || []).map((a: any) => a.titulo), total: (al || []).length, horario: h, sugestao, concorrentes: ids.length };
}

async function resumosDiarios(forcar = false) {
const br = new Date(Date.now() - 3 * 3600e3);
if (!forcar && (br.getUTCHours() < 8 || br.getUTCHours() > 10)) return 0;
const dia = br.toISOString().slice(0, 10);
const { data: pfs } = await db.from("perfis").select("id,nome,whatsapp,resumo_canal,resumo_ultimo")
.neq("resumo_canal", "off").or(`resumo_ultimo.is.null,resumo_ultimo.lt.${dia}`).order("resumo_ultimo", { ascending: true, nullsFirst: true }).limit(30);
let n = 0;
for (const pf of pfs || []) {
await db.from("perfis").update({ resumo_ultimo: dia }).eq("id", pf.id);
const p = await planoDe(pf.id);
const diario = tem(p, "resumo_diario");
if (!diario && br.getUTCDay() !== 1) continue; // Grátis: resumo da semana, às segundas
const { data: lojas } = await db.from("empresas").select("id,nome_fantasia").eq("user_id", pf.id).order("principal", { ascending: false }).order("criado_em").limit(3);
if (!lojas?.length) continue;
const partes = await Promise.all(lojas.map((e: any) => resumoDaLoja(pf.id, e, diario ? 24 : 24 * 7, br.getUTCDay())));
if (!partes.some((x) => x.concorrentes)) continue;
const nome = String(pf.nome || "").split(" ")[0] || "tudo bem";
const quando = diario ? "de hoje" : "da semana";
const linhas = partes.map((x) => {
const nov = x.total ? `${x.total} novidade${x.total > 1 ? "s" : ""} nas concorrentes: ${x.novidades.slice(0, 2).join("; ")}` : "nenhuma novidade nas concorrentes";
const hora = x.horario.faixa ? `Melhor horário para postar: ${x.horario.faixa.replace(/\s*\(.*\)/, "").toLowerCase()} (${x.horario.faixa.replace(/^[^(]*\(|\)$/g, "")})` : "";
return [lojas.length > 1 ? x.loja + ": " : "", nov, hora && ". " + hora, x.sugestao && ". Sugestão: " + x.sugestao].join("");
});
const txt = `Bom dia, ${nome}! Resumo ${quando} do Radar · ${linhas.join(" · ")} · Abra o Radar: ${SITE_URL}app.html`;
let foi = false;
if (pf.resumo_canal === "whatsapp" && pf.whatsapp) foi = await CR.enviaWhatsApp(pf.whatsapp, txt);
if (!foi) {
const { data: au } = await db.auth.admin.getUserById(pf.id).catch(() => ({ data: null } as any));
const email = au?.user?.email || "";
const corpo = `<p>Bom dia, ${esc(nome)}! Este é o seu resumo ${quando}.</p>` + partes.map((x) =>
`<div style="border:1px solid #ece8f1;border-radius:14px;padding:14px 16px;margin:12px 0">` +
(lojas.length > 1 ? `<b style="color:#17151f">${esc(x.loja)}</b><br>` : "") +
`<p style="margin:6px 0 4px;color:#17151f"><b>O que mudou:</b> ${x.total ? esc(x.novidades.slice(0, 4).join(" · ")) : "nenhuma novidade nas concorrentes."}</p>` +
(x.horario.faixa ? `<p style="margin:4px 0"><b>Melhor horário para postar:</b> ${esc(x.horario.faixa)}. É quando os posts do seu nicho recebem mais curtidas e comentários.</p>` : "") +
(x.sugestao ? `<p style="margin:4px 0"><b>O que fazer:</b> ${esc(x.sugestao)}</p>` : "") + `</div>`).join("");
foi = await enviaEmail(email, `Seu resumo ${quando} · Radar`, moldura(`Resumo ${quando}`, corpo));
}
if (foi) n++;
}
return n;
}

async function emailsDeAlerta() {
const { data: pend } = await db.from("alertas").select("*").eq("enviado", false).order("criado_em").limit(200);
if (!pend?.length) return 0;
const porUser: Record<string, any[]> = {};
pend.forEach((a: any) => (porUser[a.user_id] = porUser[a.user_id] || []).push(a));
let n = 0;
for (const [uid, lista] of Object.entries(porUser)) {
const p = await planoDe(uid);
const { data: pf } = await db.from("perfis").select("email,nome,whatsapp,whatsapp_alertas").eq("id", uid).maybeSingle();
const { data: au } = await db.auth.admin.getUserById(uid).catch(() => ({ data: null } as any));
const emailLogin = au?.user?.email || "";
if (tem(p, "whatsapp") && pf?.whatsapp_alertas && pf?.whatsapp) {
const txt = `${lista.length} novidade(s) nas concorrentes: ` + lista.slice(0, 4).map((a) => a.titulo).join(" | ");
await CR.enviaWhatsApp(pf.whatsapp, txt);
}
if (tem(p, "alertas")) {
const corpo = `<p>Olá, ${esc((pf?.nome || "").split(" ")[0])}! O Radar encontrou novidades nas suas concorrentes:</p>` + lista.slice(0, 12).map((a) =>
`<div style="border:1px solid #eeeef3;border-radius:12px;padding:12px 14px;margin:10px 0"><b style="color:#15151f">${esc(a.titulo)}</b>${a.texto ? `<div style="margin-top:4px">${esc(a.texto)}</div>` : ""}${a.link ? `<div style="margin-top:6px"><a href="${esc(a.link)}" style="color:#962fbf;font-weight:700">Ver ↗</a></div>` : ""}</div>`).join("");
if (await enviaEmail(emailLogin, `Radar: ${lista.length} novidade(s) nas concorrentes`, moldura("Novidades nas concorrentes", corpo))) n++;
}
await db.from("alertas").update({ enviado: true }).in("id", lista.map((a) => a.id));
}
return n;
}

async function relatoriosMensais() {
const agora = new Date(Date.now() - 3 * 3600e3);
if (agora.getUTCDate() > 3 || agora.getUTCHours() < 8) return 0;   // dias 1 a 3 do mês, a partir das 8h
const mes = mesAtual();
const { data: pfs } = await db.from("perfis").select("id,nome,email,ultimo_relatorio,agencia_nome").or(`ultimo_relatorio.is.null,ultimo_relatorio.neq.${mes}`).limit(30);
let n = 0;
for (const pf of pfs || []) {
const p = await planoDe(pf.id);
if (!tem(p, "relatorio_mensal")) { await db.from("perfis").update({ ultimo_relatorio: mes }).eq("id", pf.id); continue; }
const { data: lojas } = await db.from("empresas").select("*").eq("user_id", pf.id);
const desde = new Date(Date.now() - 31 * 86400e3).toISOString();
for (const emp of lojas || []) {
const { data: cs } = await db.from("concorrentes").select("id,nome,instagram").eq("empresa_id", emp.id);
const linhas: string[] = [];
for (const c of cs || []) {
const { data: hs } = await db.from("verificacoes").select("feita_em,seg:dados->instagram->seguidores,eng:dados->instagram->engajamento").eq("concorrente_id", c.id).gte("feita_em", desde).order("feita_em");
const H = (hs || []).filter((h: any) => typeof h.seg === "number");
const ini = H[0]?.seg, fim = H[H.length - 1]?.seg, eng = H[H.length - 1]?.eng;
linhas.push(`<tr><td style="padding:8px 6px;border-bottom:1px solid #eee"><b>${esc(c.nome)}</b><br><span style="color:#888">${esc(c.instagram)}</span></td><td style="padding:8px 6px;border-bottom:1px solid #eee">${fim ?? "—"}</td><td style="padding:8px 6px;border-bottom:1px solid #eee">${ini != null && fim != null ? (fim - ini >= 0 ? "+" : "") + (fim - ini) : "—"}</td><td style="padding:8px 6px;border-bottom:1px solid #eee">${eng != null ? String(eng).replace(".", ",") + "%" : "—"}</td></tr>`);
}
const { data: virais } = await db.from("analises").select("dados").eq("empresa_id", emp.id).eq("tipo", "swipe").gte("criado_em", desde).limit(5);
const corpo = `<p>Resumo dos últimos 30 dias de <b>${esc(emp.nome_fantasia)}</b>${tem(p, "marca_branca") && pf.agencia_nome ? `, preparado por <b>${esc(pf.agencia_nome)}</b>` : ""}.</p>
<table width="100%" style="border-collapse:collapse;font-size:13.5px"><tr style="color:#888;text-align:left"><th style="padding:6px">Concorrente</th><th style="padding:6px">Seguidores</th><th style="padding:6px">No mês</th><th style="padding:6px">Engaj.</th></tr>${linhas.join("") || '<tr><td colspan="4" style="padding:8px">Nenhuma concorrente cadastrada.</td></tr>'}</table>
${(virais || []).length ? `<p style="margin-top:16px"><b>Posts que mais engajaram nas concorrentes:</b></p>` + (virais || []).map((v: any) => `<p>• ${esc(v.dados?.concorrente)}: ${esc(corta(v.dados?.legenda || "", 120))} (${String(v.dados?.vezes_media || "").replace(".", ",")}x a média)</p>`).join("") : ""}
<p style="margin-top:16px">O relatório completo em PDF, com gráficos, está no Radar em <b>Planejar → Relatório PDF</b>.</p>`;
const html = moldura(`Relatório mensal · ${esc(emp.nome_fantasia)}`, corpo);
if (await enviaEmail(pf.email, `Relatório mensal de concorrência · ${emp.nome_fantasia}`, html)) n++;
if (emp.cliente_email && emp.cliente_email !== pf.email) await enviaEmail(emp.cliente_email, `Relatório mensal de concorrência · ${emp.nome_fantasia}`, html);
}
await db.from("perfis").update({ ultimo_relatorio: mes }).eq("id", pf.id);
}
return n;
}

function formStripe(o: any, pre = "", out: string[] = []) {
for (const [k, v] of Object.entries(o)) {
if (v === undefined || v === null) continue;
const key = pre ? `${pre}[${k}]` : k;
if (typeof v === "object") formStripe(v, key, out); else out.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(v)));
}
return out;
}
async function stripe(path: string, metodo = "GET", corpo?: any) {
const r = await fetch("https://api.stripe.com/v1" + path, { method: metodo, headers: { Authorization: `Bearer ${STRIPE_KEY}`, "Content-Type": "application/x-www-form-urlencoded" }, body: corpo ? formStripe(corpo).join("&") : undefined });
const j = await r.json().catch(() => ({}));
if (!r.ok) throw new Error(j?.error?.message || ("Stripe " + r.status));
return j;
}
const agoraISO = () => new Date().toISOString();
async function avisoStripeOk(raw: string, cab: string) {
if (!STRIPE_WH || !cab) return false;
const partes = cab.split(",");
const t = (partes.find((x) => x.startsWith("t=")) || "").slice(2);
const v1 = partes.filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(STRIPE_WH), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(t + "." + raw)));
const hex = Array.from(sig).map((b) => b.toString(16).padStart(2, "0")).join("");
return v1.includes(hex);
}
async function clienteStripe(uid: string, email: string) {
const { data: a } = await db.from("assinaturas").select("stripe_cliente").eq("user_id", uid).maybeSingle();
if (a?.stripe_cliente) return a.stripe_cliente;
const c = await stripe("/customers", "POST", { email, metadata: { uid } });
await db.from("assinaturas").upsert({ user_id: uid, stripe_cliente: c.id, atualizado_em: agoraISO() }, { onConflict: "user_id" });
return c.id;
}
async function novaAssinatura(uid: string, email: string, ref: string, valor: number, nome: string) {
if (!STRIPE_KEY) return { erro: "O pagamento ainda não foi configurado no Radar." };
const cli = await clienteStripe(uid, email);
const s = await stripe("/checkout/sessions", "POST", {
mode: "subscription", customer: cli, client_reference_id: uid, locale: "pt-BR",
line_items: { 0: { quantity: 1, price_data: { currency: "brl", unit_amount: Math.round(Number(valor) * 100), recurring: { interval: "month" }, product_data: { name: nome } } } },
subscription_data: { metadata: { ref } }, metadata: { ref },
success_url: SITE_URL + "app.html?sid={CHECKOUT_SESSION_ID}#planos", cancel_url: SITE_URL + "app.html#planos",
});
return { link: s.url, id: s.id };
}
async function trocaPlano(uid: string, subId: string, p: any) {
const sub = await stripe("/subscriptions/" + subId);
if (!["active", "trialing", "past_due"].includes(sub.status)) return null;
const item = sub.items?.data?.[0]?.id;
if (!item) return null;
const preco = await stripe("/prices", "POST", { currency: "brl", unit_amount: Math.round(Number(p.preco) * 100), recurring: { interval: "month" }, product_data: { name: `Radar · Plano ${p.nome}` } });
await stripe("/subscriptions/" + subId, "POST", { items: { 0: { id: item, price: preco.id } }, proration_behavior: "always_invoice", cancel_at_period_end: "false", metadata: { ref: `${uid}|${p.id}` } });
const r: any = await sincronizaAssinatura(subId, uid);
return { ...r, trocado: true };
}
async function assinar(uid: string, email: string, planoId: string) {
const { data: p } = await db.from("planos").select("*").eq("id", planoId).maybeSingle();
if (!p || !(p.preco > 0)) return { erro: "Plano inválido." };
const { data: a } = await db.from("assinaturas").select("mp_preapproval_id").eq("user_id", uid).maybeSingle();
if (STRIPE_KEY && /^sub_/.test(a?.mp_preapproval_id || "")) {
try { const t = await trocaPlano(uid, a!.mp_preapproval_id, p); if (t) return t; }
catch (e) { console.error("troca", e); return { erro: "Não foi possível trocar de plano agora. Tente de novo em instantes." }; }
}
return await novaAssinatura(uid, email, `${uid}|${p.id}`, p.preco, `Radar · Plano ${p.nome}`);
}
async function assinarExtra(uid: string, email: string, pacoteId: string) {
const { data: k } = await db.from("pacotes").select("*").eq("id", pacoteId).eq("ativo", true).maybeSingle();
if (!k) return { erro: "Pacote inválido." };
return await novaAssinatura(uid, email, `${uid}|extra|${k.id}`, k.preco, `Radar · ${k.nome}`);
}
async function cancelaStripe(id?: string | null, noFim = false) {
if (!id || !/^sub_/.test(id) || !STRIPE_KEY) return;
try { noFim ? await stripe("/subscriptions/" + id, "POST", { cancel_at_period_end: "true" }) : await stripe("/subscriptions/" + id, "DELETE"); } catch { /* já cancelada */ }
}
async function sincronizaAssinatura(subId: string, uidEsperado?: string) {
const sub = await stripe("/subscriptions/" + subId);
const ref = String(sub.metadata?.ref || "").split("|");
const uid = ref[0];
if (!uid) return { ignorado: true };
if (uidEsperado && uid !== uidEsperado) return { erro: "Assinatura de outra conta." };
if (sub.status === "incomplete") return { uid, status: "pendente", extra: ref[1] === "extra" };
const fim = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end;
const ativo = ["active", "trialing", "past_due"].includes(sub.status);
const val = fim ? new Date((Number(fim) + 3 * 86400) * 1000).toISOString() : null;
if (ref[1] === "extra") {
const { data: k } = await db.from("pacotes").select("quantidade").eq("id", ref[2]).maybeSingle();
await db.from("extras").upsert({ user_id: uid, pacote: ref[2], quantidade: k?.quantidade || 1, mp_preapproval_id: subId, status: ativo ? "ativa" : "cancelada", valido_ate: ativo ? val : agoraISO(), cancela_fim: !!sub.cancel_at_period_end, atualizado_em: agoraISO() }, { onConflict: "mp_preapproval_id" });
return { uid, status: ativo ? "ativa" : "cancelada", extra: true };
}
const { data: a } = await db.from("assinaturas").select("mp_preapproval_id").eq("user_id", uid).maybeSingle();
const atual = a?.mp_preapproval_id || null;
if (!ativo) {
if (atual === subId) await db.from("assinaturas").upsert({ user_id: uid, plano: "gratis", status: "ativa", mp_preapproval_id: null, valido_ate: null, cancela_fim: false, atualizado_em: agoraISO() }, { onConflict: "user_id" });
delete cachePlano[uid];
return { uid, status: sub.status };
}
if (atual && atual !== subId && /^sub_/.test(atual)) {
let velha: any = null;
try { velha = await stripe("/subscriptions/" + atual); } catch { /* já não existe */ }
if (velha && ["active", "trialing", "past_due"].includes(velha.status) && velha.created > sub.created) { await cancelaStripe(subId); return { uid, status: "substituida" }; }
await cancelaStripe(atual);
}
await db.from("assinaturas").upsert({ user_id: uid, plano: ref[1], status: "ativa", mp_preapproval_id: subId, valido_ate: val, cancela_fim: !!sub.cancel_at_period_end, atualizado_em: agoraISO() }, { onConflict: "user_id" });
delete cachePlano[uid];
return { uid, status: "ativa" };
}

declare const EdgeRuntime: any;
async function emSegundoPlano(uid: string, acao: string, assincrono: boolean, fn: () => Promise<any>) {
if (!assincrono || typeof EdgeRuntime === "undefined" || !EdgeRuntime?.waitUntil) return resp(await fn());
const { data: t, error } = await db.from("tarefas").insert({ user_id: uid, acao }).select("id").single();
if (error || !t) return resp(await fn());
EdgeRuntime.waitUntil((async () => {
let r: any;
try { r = await fn(); } catch (e) { r = { erro: e instanceof Error ? e.message : String(e) }; }
await db.from("tarefas").update({ status: "pronto", resultado: r ?? {}, atualizado_em: new Date().toISOString() }).eq("id", t.id);
})());
return resp({ tarefa: t.id });
}
async function empresaDo(uid: string, empresaId?: string) {
if (empresaId) {
const { data } = await db.from("empresas").select("*").eq("id", empresaId).eq("user_id", uid).maybeSingle();
if (data) return data;
}
const { data } = await db.from("empresas").select("*").eq("user_id", uid).order("principal", { ascending: false }).order("criado_em").limit(1).maybeSingle();
return data;
}

const CR = montaCriacao({ db, corta, lerSite, salva, lerInstagram, gemini, iaVisao, lojaTxt, contexto, ADAPTA, hoje, env, tem, planoDe, GRAPH, UA, baixa, urlDe });
const EX = montaExtras({ db, env, corta, salva, SITE_URL });

Deno.serve(async (req: Request) => {
if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
try {
const url = new URL(req.url);
const raw = await req.text().catch(() => "");
let body: any = {};
try { body = raw ? JSON.parse(raw) : {}; } catch { body = {}; }

if (url.searchParams.get("stripe") === "1") {
if (!(await avisoStripeOk(raw, req.headers.get("stripe-signature") || ""))) return resp({ erro: "Assinatura inválida." }, 400);
const o = body?.data?.object || {};
const sid = o.object === "subscription" ? o.id : (o.subscription || o.parent?.subscription_details?.subscription || "");
if (sid && STRIPE_KEY) { try { await sincronizaAssinatura(String(typeof sid === "object" ? sid.id : sid)); } catch (e) { console.error("stripe", e); } }
return resp({ ok: true });
}

const diagOk = !!CRON_SECRET && (url.searchParams.get("segredo") === CRON_SECRET || req.headers.get("x-cron-secret") === CRON_SECRET);
if (url.searchParams.get("diag") && !diagOk) return resp({ erro: "Diagnóstico protegido. Use ?diag=1&segredo=SEU_CRON_SECRET." }, 403);
if (url.searchParams.get("diag") === "img") {
if (Date.now() - ultimoDiag < 60e3) return resp({ erro: "Espere 1 minuto entre diagnósticos." }, 429);
ultimoDiag = Date.now();
const conta = env("CF_ACCOUNT_ID"), tok = env("CF_API_TOKEN"), modelo = env("CF_IMAGE_MODEL") || "@cf/black-forest-labs/flux-1-schnell";
const out: any = { tem_id_da_conta: !!conta, tamanho_id: conta.length, tem_chave: !!tok, modelo };
if (!conta || !tok) return resp({ ...out, erro: "Faltam os Secrets CF_ACCOUNT_ID e/ou CF_API_TOKEN no Supabase." });
if (/\s/.test(conta + tok)) out.aviso = "O ID ou a chave têm espaço ou quebra de linha. Cole de novo sem espaços.";
const t0 = Date.now();
try {
const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${conta.trim()}/ai/run/${modelo}`, { method: "POST", signal: AbortSignal.timeout(60000),
headers: { Authorization: `Bearer ${tok.trim()}`, "Content-Type": "application/json" }, body: JSON.stringify({ prompt: "minimal red abstract background, no text", steps: 4 }) });
const tipo = r.headers.get("content-type") || "";
out.status = r.status; out.ms = Date.now() - t0; out.tipo_resposta = tipo;
if (/json/.test(tipo)) { const j: any = await r.json().catch(() => ({})); out.ok = !!j?.result?.image; out.tamanho_imagem = (j?.result?.image || "").length; if (!out.ok) out.resposta = JSON.stringify({ success: j?.success, errors: j?.errors, messages: j?.messages }).slice(0, 600); }
else { const b = await r.arrayBuffer(); out.ok = r.ok && b.byteLength > 1000; out.tamanho_imagem = b.byteLength; }
} catch (e) { out.ok = false; out.erro = String(e).slice(0, 300); out.ms = Date.now() - t0; }
return resp(out);
}
if (url.searchParams.get("diag") === "1") {
if (Date.now() - ultimoDiag < 60e3) return resp({ erro: "Espere 1 minuto entre diagnósticos." }, 429);
ultimoDiag = Date.now();
const teste = 'Responda APENAS com este JSON: {"ok": true, "frase": "uma frase curta sobre pizza"}';
const out: any = { imagens_cloudflare: !!(env("CF_ACCOUNT_ID") && env("CF_API_TOKEN")), gemini_chave: !!GEMINI_KEY, claude_chave: !!ANTHROPIC_KEY, groq_chave: !!GROQ_KEY, openrouter_chave: !!OPENROUTER_KEY, modelo_configurado: env("GEMINI_MODEL") || null, testes: [] };
const tst = async (nome: string, fn: () => Promise<any>) => { const t0 = Date.now(); try { const r = await fn(); out.testes.push({ modelo: r?.modelo || nome, ok: true, ms: Date.now() - t0 }); } catch (e) { out.testes.push({ modelo: nome, ok: false, ms: Date.now() - t0, erro: corta(String(e), 300) }); } };
if (GROQ_KEY) await tst("groq", () => tentaGroq(teste, 25000));
if (OPENROUTER_KEY) { await tst("openrouter", () => tentaOpenRouter(teste, 30000)); out.openrouter_gratis = livresCache.lista; }
if (ANTHROPIC_KEY) { const t0 = Date.now(); try { await chamaClaude(teste, 30000); out.testes.push({ modelo: CLAUDE_MODELO, ok: true, ms: Date.now() - t0 }); } catch (e) { out.testes.push({ modelo: CLAUDE_MODELO, ok: false, ms: Date.now() - t0, erro: corta(String(e), 300) }); } }
if (GEMINI_KEY) {
const lista = await modelosDisponiveis();
out.modelos_disponiveis = lista.slice(0, 10);
for (const m of [...new Set([env("GEMINI_MODEL"), ...lista.slice(0, 3)].filter(Boolean))].slice(0, 4)) {
const t0 = Date.now();
try { await chamaModelo(m as string, teste, true, 30000); out.testes.push({ modelo: m, ok: true, ms: Date.now() - t0, sem_pensar: !semPensar[m as string] }); }
catch (e) { out.testes.push({ modelo: m, ok: false, ms: Date.now() - t0, erro: corta(String(e), 300) }); }
}
}
return resp(out);
}

if (CRON_SECRET && req.headers.get("x-cron-secret") === CRON_SECRET) {
await db.rpc("vencer_assinaturas").then(() => {}, () => {});
await db.rpc("fim_testes").then(() => {}, () => {});
const limite = new Date(Date.now() - SEIS_HORAS + 5 * 60 * 1000).toISOString();
const { data: candidatos, error } = await db.from("concorrentes").select("*").eq("pausada", false)
.lte("ultima_verificacao", limite).order("ultima_verificacao", { ascending: true }).limit(60);
if (error) return resp({ erro: error.message }, 500);
const lista: any[] = [];
for (const c of candidatos || []) {
const p = await planoDe(c.user_id);
if (Date.now() - Date.parse(c.ultima_verificacao) >= (p.intervalo_horas || 6) * 3600e3 - 5 * 60e3) lista.push(c);
if (lista.length >= POR_RODADA) break;
}
const feitos: any[] = [];
const t0 = Date.now();
for (let i = 0; i < lista.length; i += JUNTAS) {
if (Date.now() - t0 > 90e3) break;
await Promise.all(lista.slice(i, i + JUNTAS).map(async (c) => {
try { const r = await verificar(c); feitos.push({ nome: r.nome, site_ok: r.site_ok, ig_ok: r.ig_ok, ia_ok: r.ia_ok }); }
catch (e) { feitos.push({ nome: c.nome, erro: String(e) }); }
}));
}
// hashtags acompanhadas ficam desligadas (usavam o limite de 30 hashtags por semana da Meta); liga com LER_TERMOS=1
const { data: ts } = env("LER_TERMOS") === "1" ? await db.from("termos").select("*").lte("ultima_leitura", limite).order("ultima_leitura", { ascending: true }).limit(5) : { data: [] } as any;
let termos = 0;
for (const t of ts || []) { try { await atualizarTermo(t); termos++; } catch { /* segue */ } }
const emails = await emailsDeAlerta().catch(() => 0);
const relatorios = await relatoriosMensais().catch(() => 0);
const resumos = await resumosDiarios().catch((e) => { console.error("resumo", e); return 0; });
await db.from("tarefas").delete().lt("criado_em", new Date(Date.now() - 86400e3).toISOString()).then(() => {}, () => {});
await db.from("uso_baldes").delete().lt("criado_em", new Date(Date.now() - 2 * 86400e3).toISOString()).then(() => {}, () => {});
const medidos = await CR.medirConteudos().catch((e) => { console.error("medir", e); return 0; });
const google = await CR.googleDoDia().catch((e) => { console.error("google", e); return 0; });
return resp({ verificados: feitos.length, feitos, termos, emails, relatorios, resumos, medidos, google });
}

const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
const { data: u } = await db.auth.getUser(token);
if (!u?.user) return resp({ erro: "Faça login de novo." }, 401);
const uid = u.user.id;

if (body.acao === "apagar_conta") {
const { data: a } = await db.from("assinaturas").select("mp_preapproval_id").eq("user_id", uid).maybeSingle();
const { data: ex } = await db.from("extras").select("mp_preapproval_id").eq("user_id", uid).in("status", ["ativa", "pendente"]);
for (const id of [a?.mp_preapproval_id, ...(ex || []).map((x: any) => x.mp_preapproval_id)]) await cancelaStripe(id);
const { error } = await db.auth.admin.deleteUser(uid);
return error ? resp({ erro: error.message }, 500) : resp({ ok: true });
}
if (body.acao === "assinar") return resp(await assinar(uid, u.user.email || "", body.plano));
if (body.acao === "assinar_extra") return resp(await assinarExtra(uid, u.user.email || "", body.pacote));
if (body.acao === "cancelar_extra") {
const { data: x } = await db.from("extras").select("*").eq("id", body.extra_id).eq("user_id", uid).maybeSingle();
if (!x) return resp({ erro: "Pacote não encontrado." }, 404);
if (/^sub_/.test(x.mp_preapproval_id || "") && x.status === "ativa") {
await cancelaStripe(x.mp_preapproval_id, true);
await db.from("extras").update({ cancela_fim: true, atualizado_em: new Date().toISOString() }).eq("id", x.id);
} else {
await cancelaStripe(x.mp_preapproval_id);
await db.from("extras").update({ status: "cancelada", atualizado_em: new Date().toISOString() }).eq("id", x.id);
}
return resp({ ok: true });
}
if (body.acao === "cancelar_assinatura") {
const { data: a } = await db.from("assinaturas").select("mp_preapproval_id").eq("user_id", uid).maybeSingle();
if (!a?.mp_preapproval_id) return resp({ erro: "Não há assinatura paga ativa." });
await cancelaStripe(a.mp_preapproval_id, true);
await db.from("assinaturas").update({ cancela_fim: true, atualizado_em: agoraISO() }).eq("user_id", uid);
return resp({ ok: true });
}
if (body.acao === "portal") {
const { data: a } = await db.from("assinaturas").select("stripe_cliente").eq("user_id", uid).maybeSingle();
if (!a?.stripe_cliente || !STRIPE_KEY) return resp({ erro: "Você ainda não tem pagamentos no Radar." });
const ps = await stripe("/billing_portal/sessions", "POST", { customer: a.stripe_cliente, return_url: SITE_URL + "app.html#planos", locale: "pt-BR" });
return resp({ link: ps.url });
}
if (body.acao === "sincronizar_assinatura") {
const { data: a } = await db.from("assinaturas").select("mp_preapproval_id").eq("user_id", uid).maybeSingle();
if (!STRIPE_KEY) return resp({ ok: true });
let id = String(a?.mp_preapproval_id || "");
if (body.sessao) {
const cs = await stripe("/checkout/sessions/" + encodeURIComponent(String(body.sessao)));
if (cs.client_reference_id !== uid) return resp({ erro: "Pagamento de outra conta." }, 403);
id = String(cs.subscription || "");
}
if (!/^sub_/.test(id)) return resp({ status: "pendente" });
const r: any = await sincronizaAssinatura(id, uid);
return r.erro ? resp(r, 403) : resp(r);
}

const p = await planoDe(uid);
const emp = await empresaDo(uid, body.empresa_id);
if (!emp && body.acao) return resp({ erro: "Loja não encontrada." }, 404);
const rec = PRECISA[body.acao];
if (rec && !tem(p, rec)) return resp({ erro: `${NOME_REC[rec] || "Este recurso"} não está no plano ${p.nome}. Veja os planos para liberar.`, bloqueado: rec }, 403);
if (!(await balde(uid, "min:" + minutoAtual(), 8))) return resp({ erro: "Muitos pedidos em sequência. Espere 1 minuto e tente de novo.", limite: true }, 429);
const DIA: Record<string, number> = { briefing: 30, produtos: 10, indice: 10, termo: 20, imagem: 60, sugerir: 5, gbp_responder: 40, gbp_atualizar: 6, gbp_link: 20 };
if (DIA[body.acao] && !(await balde(uid, "dia:" + hoje() + ":" + body.acao, DIA[body.acao]))) return resp({ erro: "Você chegou ao limite de hoje para esta ação. Amanhã libera de novo.", limite: true }, 429);
if (body.acao === "google") {
const { data: g } = await db.from("analises").select("dados,criado_em").eq("empresa_id", emp.id).eq("tipo", "google").eq("chave", "atual").maybeSingle();
if (g && Date.now() - Date.parse(g.criado_em) < 20 * 3600e3) return resp({ ...(g.dados || {}), aviso: "As avaliações já foram atualizadas hoje. O Radar atualiza de novo amanhã." });
}
if (["perfil", "calendario", "campanha", "reescrever", "gerar", "ajustar", "voz", "responder", "google", "marca", "carrossel", "pagina", "turbinar"].includes(body.acao)) {
const lim = await gastaIA(uid, p);
if (lim) return resp(lim, 429);
}
const bg = (fn: () => Promise<any>) => emSegundoPlano(uid, body.acao || "verificar", !!body.async, fn);
if (body.acao === "perfil") return await bg(() => analisarPerfil(emp));
if (body.acao === "calendario") return await bg(() => gerarCalendario(emp, body.datas || []));
if (body.acao === "reescrever") return await bg(() => reescreverLegenda(emp, body.legenda, body.concorrente, body.tipo));
if (body.acao === "campanha") return await bg(() => gerarCampanha(emp, body.data));
if (body.acao === "gerar") return await bg(() => CR.gerarLivre(emp, body));
if (body.acao === "ajustar") return await bg(() => CR.ajustarTexto(emp, body.texto, body.pedido));
if (body.acao === "voz") return await bg(() => CR.aprenderVoz(emp));
if (body.acao === "marca") return await bg(() => CR.perfilMarca(emp));
if (body.acao === "briefing") return await bg(() => CR.briefing(emp, body));
if (body.acao === "carrossel") return await bg(() => CR.gerarCarrossel(emp, body));
if (body.acao === "pagina") return await bg(() => CR.refazerPagina(emp, body));
if (body.acao === "imagem_ia") return await bg(() => CR.imagemIA(emp, body));
if (body.acao === "turbinar") return await bg(() => CR.turbinarPost(emp, body));
if (body.acao === "produtos") return await bg(() => CR.meusProdutos(emp, true));
if (body.acao === "imagem") return resp(await CR.imagemComoDados(String(body.url || "")));
if (body.acao === "google") return await bg(() => CR.atualizarGoogle(emp));
if (body.acao === "responder") return await bg(() => CR.responderAvaliacao(emp, body.avaliacao));
if (body.acao === "indice") return await bg(async () => { const r = await indiceNicho(emp); await salva(emp, "indice", "atual", r); return r; });
if (body.acao === "sugerir") return await bg(() => sugerirConcorrentes(emp));
if (body.acao === "gbp_status") return resp(await EX.gbpStatus(emp));
if (body.acao === "gbp_link") return resp(await EX.gbpLink(uid, emp));
if (body.acao === "gbp_conectar") return resp(await EX.gbpConectar(uid, emp, String(body.code || ""), String(body.state || "")));
if (body.acao === "gbp_escolher") return resp(await EX.gbpEscolher(emp, body.i));
if (body.acao === "gbp_painel" || body.acao === "gbp_atualizar") return resp(await EX.gbpPainel(emp, body.acao === "gbp_atualizar"));
if (body.acao === "gbp_responder") return resp(await EX.gbpResponder(emp, String(body.id || ""), String(body.texto || "")));
if (body.acao === "gbp_desconectar") return resp(await EX.gbpDesconectar(emp));
if (body.acao === "termo") {
const { data: t } = await db.from("termos").select("*").eq("id", body.termo_id).eq("user_id", uid).maybeSingle();
if (!t) return resp({ erro: "Termo não encontrado." }, 404);
return await bg(() => atualizarTermo(t));
}

if (!body.concorrente_id) return resp({ erro: "concorrente_id faltando" }, 400);
const { data: c } = await db.from("concorrentes").select("*").eq("id", body.concorrente_id).eq("user_id", uid).maybeSingle();
if (!c) return resp({ erro: "Concorrente não encontrada." }, 404);
if (c.pausada) return resp({ erro: "Esta concorrente está pausada porque passou do limite do seu plano. Compre vagas extras ou mude de plano para voltar a ler.", pausada: true }, 403);
const { data: ultV } = await db.from("verificacoes").select("dados").eq("concorrente_id", c.id).order("feita_em", { ascending: false }).limit(1).maybeSingle();
const podeRepetir = !ultV || !ultV.dados?.ia || ultV.dados.ia.erro || (ultV.dados.versao || 0) < 6;
const espera = p.id === "gratis" ? 60 : 10; // minutos entre verificações manuais
if (podeRepetir && ultV && !(await balde(uid, "dia:" + hoje() + ":repetir", 20))) return resp({ erro: "Você chegou ao limite de verificações de hoje. Amanhã libera de novo.", limite: true }, 429);
if (!podeRepetir && Date.now() - Date.parse(c.ultima_verificacao) < espera * 60 * 1000)
return resp({ erro: p.id === "gratis" ? "No plano Grátis dá para verificar de novo 1 vez por hora. Nos planos pagos, a cada 10 minutos." : "Essa concorrente foi verificada há poucos minutos. Tente de novo daqui a pouco." }, 429);
return await bg(() => verificar(c, true));
} catch (e) {
console.error("erro", e);
return resp({ erro: "Algo deu errado aqui. Tente de novo em instantes." }, 500);
}
});

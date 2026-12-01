// =====================================================================
// Radar · integrações da etapa 18
// Mercado Livre (preços das concorrentes), Perfil da Empresa no Google
// (da própria loja) e IBGE (população da cidade).
// =====================================================================
export function montaExtras(G: any) {
const { db, env, corta, salva, SITE_URL } = G;
const semAcento = (t: string) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const reais = (v: number) => "R$ " + Number(v).toFixed(2).replace(".", ",");
const tempo = (ms: number) => AbortSignal.timeout(ms);

// ---------------------------------------------------------------- Mercado Livre
const ML_ID = env("ML_CLIENT_ID"), ML_SECRET = env("ML_CLIENT_SECRET");
let mlTok = { t: "", ate: 0 };
async function tokenML() {
if (!ML_ID || !ML_SECRET) return "";
if (mlTok.t && Date.now() < mlTok.ate) return mlTok.t;
try {
const r = await fetch("https://api.mercadolibre.com/oauth/token", { method: "POST", signal: tempo(10000),
headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
body: new URLSearchParams({ grant_type: "client_credentials", client_id: ML_ID, client_secret: ML_SECRET }) });
const j = await r.json();
if (!r.ok || !j.access_token) return "";
mlTok = { t: j.access_token, ate: Date.now() + Math.max(600, (j.expires_in || 21600) - 300) * 1000 };
return mlTok.t;
} catch { return ""; }
}
// aceita apelido, @apelido ou links do Mercado Livre
function refML(ref: string) {
const s = String(ref || "").trim();
let m = s.match(/_CustId_(\d+)/i);
if (m) return { seller_id: m[1] };
m = s.match(/perfil\.mercadoli[vb]re\.com\.br\/([^/?#]+)/i) || s.match(/mercadoli[vb]re\.com\.br\/(?:pagina|loja)\/([^/?#]+)/i);
if (m) return { nickname: decodeURIComponent(m[1]).replace(/\+/g, " ").trim() };
if (/^https?:\/\//i.test(s)) return null;
const n = s.replace(/^@/, "").trim();
return n && n.length <= 60 ? { nickname: n } : null;
}
async function lerMercadoLivre(ref: string) {
const q = refML(ref);
if (!q) return { ok: false, erro: "Não entendi o endereço do Mercado Livre. Use o apelido da loja ou o link do perfil dela." };
const tok = await tokenML();
if (!tok) return { ok: false, erro: ML_ID ? "O Mercado Livre não liberou o acesso do Radar agora. Tente mais tarde." : "A leitura do Mercado Livre ainda não foi ativada no Radar." };
const p = new URLSearchParams({ limit: "50", ...(q as any) });
try {
const r = await fetch("https://api.mercadolibre.com/sites/MLB/search?" + p, { signal: tempo(15000), headers: { Authorization: "Bearer " + tok, Accept: "application/json" } });
if (r.status === 401 || r.status === 403) return { ok: false, erro: "O Mercado Livre bloqueou a busca de anúncios para o Radar. Os outros dados da concorrente continuam funcionando.", bloqueado: true };
const j = await r.json();
if (!r.ok) return { ok: false, erro: "Não foi possível ler o Mercado Livre agora (" + r.status + ")." };
const itens = (j.results || []) as any[];
if (!itens.length) return { ok: false, erro: "Não achamos anúncios ativos dessa loja no Mercado Livre. Confira o apelido." };
const produtos = itens.slice(0, 40).map((x) => ({
id: x.id, nome: corta(x.title || "", 120), preco: Number(x.price) || 0, de: x.original_price ? Number(x.original_price) : null,
desconto: x.original_price && x.price ? Math.round((1 - x.price / x.original_price) * 100) : 0, foto: String(x.thumbnail || "").replace(/^http:/, "https:"),
link: x.permalink || "", vendidos: x.sold_quantity ?? null, frete_gratis: !!x.shipping?.free_shipping,
}));
const ps = produtos.map((x) => x.preco).filter((x) => x > 0).sort((a, b) => a - b);
return {
ok: true, vendedor: { id: j.seller?.id || itens[0]?.seller?.id || null, apelido: j.seller?.nickname || (q as any).nickname || "" },
total: j.paging?.total || itens.length, produtos,
em_promocao: produtos.filter((x) => x.desconto >= 5).length,
frete_gratis: produtos.filter((x) => x.frete_gratis).length,
faixa_precos: ps.length ? { min: ps[0], mediana: ps[Math.floor(ps.length / 2)], max: ps[ps.length - 1] } : null,
};
} catch (e) { return { ok: false, erro: "Não foi possível ler o Mercado Livre agora." }; }
}

// compara preços produto a produto (site ou Mercado Livre)
function mudouPrecos(antes: any, agora: any, origem: string) {
const out = { quedas: [] as any[], altas: [] as any[], novos: 0, origem };
if (!antes?.ok || !agora?.ok) return out;
const chave = (p: any) => p.id || p.link || semAcento(p.nome).slice(0, 60);
const velhos = new Map((antes.produtos || []).map((p: any) => [chave(p), p]));
for (const p of agora.produtos || []) {
const v: any = velhos.get(chave(p));
if (!v) { out.novos++; continue; }
if (!(v.preco > 0) || !(p.preco > 0)) continue;
const pct = Math.round((p.preco / v.preco - 1) * 100);
if (pct <= -5) out.quedas.push({ nome: p.nome, de: v.preco, para: p.preco, pct, link: p.link, foto: p.foto });
else if (pct >= 5) out.altas.push({ nome: p.nome, de: v.preco, para: p.preco, pct, link: p.link, foto: p.foto });
}
out.quedas.sort((a, b) => a.pct - b.pct); out.altas.sort((a, b) => b.pct - a.pct);
if (!(antes.produtos || []).length) out.novos = 0;
return out;
}
function textosPrecos(pr: any) {
const onde = pr.origem === "mercadolivre" ? " no Mercado Livre" : " no site";
const m: string[] = [];
pr.quedas.slice(0, 2).forEach((q: any) => m.push(`Baixou o preço${onde}: ${corta(q.nome, 60)} de ${reais(q.de)} para ${reais(q.para)} (${q.pct}%)`));
pr.altas.slice(0, 1).forEach((q: any) => m.push(`Subiu o preço${onde}: ${corta(q.nome, 60)} de ${reais(q.de)} para ${reais(q.para)} (+${q.pct}%)`));
if (pr.novos >= 3) m.push(`${pr.novos} anúncios novos${onde}`);
return m;
}

// ---------------------------------------------------------------- IBGE
async function cidadeIBGE(cidade: string, ufPadrao = "") {
const partes = String(cidade || "").split(/[,\-\/]/).map((x) => x.trim()).filter(Boolean);
if (!partes.length) return null;
const nome = partes[0], uf = (partes.find((x) => /^[A-Za-z]{2}$/.test(x)) || ufPadrao || "").toUpperCase();
if (!/^[A-Z]{2}$/.test(uf)) return null;
const chave = semAcento(nome) + "|" + uf;
const { data: c } = await db.from("ibge_cidades").select("*").eq("chave", chave).maybeSingle();
if (c && Date.now() - Date.parse(c.lido_em) < 180 * 864e5) return c.populacao ? c : null;
try {
const r = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`, { signal: tempo(12000) });
const lista = r.ok ? await r.json() : [];
const mun = (lista || []).find((m: any) => semAcento(m.nome) === semAcento(nome));
if (!mun) { await db.from("ibge_cidades").upsert({ chave, nome, uf, codigo: null, populacao: null, ano: null, lido_em: new Date().toISOString() }); return null; }
const r2 = await fetch(`https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/-1/variaveis/9324?localidades=N6[${mun.id}]`, { signal: tempo(12000) });
const j = r2.ok ? await r2.json() : [];
const serie = j?.[0]?.resultados?.[0]?.series?.[0]?.serie || {};
const ano = Object.keys(serie).sort().pop();
const pop = ano ? Number(String(serie[ano]).replace(/\D/g, "")) : 0;
const linha = { chave, codigo: String(mun.id), nome: mun.nome, uf, populacao: pop || null, ano: ano ? Number(ano) : null, lido_em: new Date().toISOString() };
await db.from("ibge_cidades").upsert(linha);
return pop ? linha : null;
} catch { return null; }
}

// ---------------------------------------------------------------- Perfil da Empresa no Google
const GBP_ID = env("GBP_CLIENT_ID"), GBP_SECRET = env("GBP_CLIENT_SECRET");
const VOLTA = () => (SITE_URL || "").replace(/\/?$/, "/") + "google.html";
const SEGREDO = env("CRON_SECRET") || env("SUPABASE_SERVICE_ROLE_KEY") || "radar";
async function assina(txt: string) {
const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(SEGREDO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(txt)));
return [...s].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const naoAtivado = { erro: "A conexão com o Perfil da Empresa no Google ainda não foi ativada no Radar." };
function erroGoogle(j: any, status: number) {
const msg = String(j?.error?.message || j?.error_description || j?.error || status);
if (/has not been used|is disabled|SERVICE_DISABLED|quota|RATE_LIMIT|PERMISSION_DENIED/i.test(msg) || status === 403 || status === 429)
return "O Google ainda não liberou para o Radar essa parte do Perfil da Empresa. Assim que o acesso for aprovado, ela passa a funcionar sozinha.";
if (status === 401 || /invalid_grant/i.test(msg)) return "A conexão com o Google expirou. Conecte de novo.";
return "O Google não respondeu agora (" + corta(msg, 120) + "). Tente de novo mais tarde.";
}
async function gbpLink(uid: string, emp: any) {
if (!GBP_ID || !GBP_SECRET) return naoAtivado;
const ts = Date.now().toString(36), base = `${uid}.${emp.id}.${ts}`;
const state = base + "." + (await assina(base));
const p = new URLSearchParams({ client_id: GBP_ID, redirect_uri: VOLTA(), response_type: "code", scope: "https://www.googleapis.com/auth/business.manage",
access_type: "offline", prompt: "consent", include_granted_scopes: "true", state });
return { url: "https://accounts.google.com/o/oauth2/v2/auth?" + p };
}
async function tokenGBP(refresh: string) {
const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", signal: tempo(12000), headers: { "Content-Type": "application/x-www-form-urlencoded" },
body: new URLSearchParams({ client_id: GBP_ID, client_secret: GBP_SECRET, refresh_token: refresh, grant_type: "refresh_token" }) });
const j = await r.json();
if (!r.ok || !j.access_token) throw new Error(erroGoogle(j, r.status));
return j.access_token as string;
}
async function gGet(url: string, tok: string) {
const r = await fetch(url, { signal: tempo(15000), headers: { Authorization: "Bearer " + tok } });
const j = await r.json().catch(() => ({}));
if (!r.ok) throw new Error(erroGoogle(j, r.status));
return j;
}
async function listaLocais(tok: string) {
const contas = await gGet("https://mybusinessaccountmanagement.googleapis.com/v1/accounts?pageSize=20", tok);
const locais: any[] = [];
for (const a of (contas.accounts || []).slice(0, 5)) {
const l = await gGet(`https://mybusinessbusinessinformation.googleapis.com/v1/${a.name}/locations?readMask=name,title,storefrontAddress&pageSize=50`, tok);
(l.locations || []).forEach((x: any) => locais.push({ conta: a.name, local: x.name, nome: x.title || "", cidade: x.storefrontAddress?.locality || "", endereco: (x.storefrontAddress?.addressLines || []).join(", ") }));
}
return locais;
}
async function gbpConectar(uid: string, emp: any, code: string, state: string) {
if (!GBP_ID || !GBP_SECRET) return naoAtivado;
const [u, e, ts, sig] = String(state || "").split(".");
if (!u || u !== uid || e !== emp.id || sig !== (await assina(`${u}.${e}.${ts}`)) || Date.now() - parseInt(ts, 36) > 30 * 60e3)
return { erro: "Esse link de conexão expirou ou é de outra conta. Toque em Conectar de novo." };
const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", signal: tempo(12000), headers: { "Content-Type": "application/x-www-form-urlencoded" },
body: new URLSearchParams({ code, client_id: GBP_ID, client_secret: GBP_SECRET, redirect_uri: VOLTA(), grant_type: "authorization_code" }) });
const j = await r.json();
if (!r.ok || !j.access_token) return { erro: erroGoogle(j, r.status) };
if (!j.refresh_token) return { erro: "O Google não liberou o acesso contínuo. Toque em Conectar de novo e aceite todas as permissões." };
let locais: any[] = [], aviso = "";
try { locais = await listaLocais(j.access_token); } catch (e) { aviso = (e as Error).message; }
const um = locais.length === 1 ? locais[0] : null;
await db.from("google_contas").upsert({ empresa_id: emp.id, user_id: uid, refresh_token: j.refresh_token, locais, conta: um?.conta || null, local: um?.local || null, local_nome: um?.nome || null, conectado_em: new Date().toISOString() });
return { ok: true, conectado: true, local_nome: um?.nome || null, locais: um ? [] : locais.map((x, i) => ({ i, nome: x.nome, cidade: x.cidade, endereco: x.endereco })), aviso };
}
async function linha(emp: any) { const { data } = await db.from("google_contas").select("*").eq("empresa_id", emp.id).maybeSingle(); return data; }
async function gbpStatus(emp: any) {
if (!GBP_ID || !GBP_SECRET) return { ativo: false, conectado: false };
const g = await linha(emp);
if (!g) return { ativo: true, conectado: false };
return { ativo: true, conectado: true, local_nome: g.local_nome, escolher: !g.local ? (g.locais || []).map((x: any, i: number) => ({ i, nome: x.nome, cidade: x.cidade, endereco: x.endereco })) : [] };
}
async function gbpEscolher(emp: any, i: number) {
const g = await linha(emp); const x = g?.locais?.[Number(i)];
if (!x) return { erro: "Escolha uma das lojas da lista." };
await db.from("google_contas").update({ conta: x.conta, local: x.local, local_nome: x.nome }).eq("empresa_id", emp.id);
return { ok: true, local_nome: x.nome };
}
const ESTRELAS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
const dia = (d: Date) => ({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() });
async function gbpPainel(emp: any, forcar = false) {
const g = await linha(emp);
if (!g) return { conectado: false };
if (!g.local) return { conectado: true, escolher: true };
if (!forcar) {
const { data: c } = await db.from("analises").select("dados,criado_em").eq("empresa_id", emp.id).eq("tipo", "gbp").eq("chave", "painel").maybeSingle();
if (c && Date.now() - Date.parse(c.criado_em) < 6 * 3600e3) return c.dados;
}
let tok = "";
try { tok = await tokenGBP(g.refresh_token); } catch (e) { return { conectado: true, local_nome: g.local_nome, erro: (e as Error).message }; }
const out: any = { conectado: true, local_nome: g.local_nome, lido_em: new Date().toISOString() };
// avaliações (API v4)
try {
const j = await gGet(`https://mybusiness.googleapis.com/v4/${g.conta}/${g.local}/reviews?pageSize=20&orderBy=updateTime%20desc`, tok);
out.nota = j.averageRating ?? null; out.total = j.totalReviewCount ?? null;
out.avaliacoes = (j.reviews || []).map((v: any) => ({ id: v.name, autor: v.reviewer?.displayName || "Cliente", nota: ESTRELAS[v.starRating] || 0, texto: corta(v.comment || "", 800),
quando: v.createTime, resposta: v.reviewReply?.comment || "" }));
} catch (e) { out.erro_avaliacoes = (e as Error).message; }
// ligações, rotas, cliques e aparições (últimos 28 dias contra os 28 anteriores)
try {
const fim = new Date(Date.now() - 3 * 864e5), ini = new Date(fim.getTime() - 55 * 864e5), a = dia(ini), b = dia(fim);
const M = ["CALL_CLICKS", "BUSINESS_DIRECTION_REQUESTS", "WEBSITE_CLICKS", "BUSINESS_IMPRESSIONS_MOBILE_SEARCH", "BUSINESS_IMPRESSIONS_MOBILE_MAPS", "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH", "BUSINESS_IMPRESSIONS_DESKTOP_MAPS"];
const p = new URLSearchParams(); M.forEach((m) => p.append("dailyMetrics", m));
p.set("dailyRange.start_date.year", String(a.y)); p.set("dailyRange.start_date.month", String(a.m)); p.set("dailyRange.start_date.day", String(a.d));
p.set("dailyRange.end_date.year", String(b.y)); p.set("dailyRange.end_date.month", String(b.m)); p.set("dailyRange.end_date.day", String(b.d));
const j = await gGet(`https://businessprofileperformance.googleapis.com/v1/${g.local}:fetchMultiDailyMetricsTimeSeries?` + p, tok);
const corte = Date.UTC(fim.getUTCFullYear(), fim.getUTCMonth(), fim.getUTCDate()) - 27 * 864e5;
const soma: Record<string, [number, number]> = {};
for (const bloco of j.multiDailyMetricTimeSeries || []) for (const s of bloco.dailyMetricTimeSeries || []) {
const k = s.dailyMetric; soma[k] = soma[k] || [0, 0];
for (const v of s.timeSeries?.datedValues || []) { const t = Date.UTC(v.date.year, v.date.month - 1, v.date.day); soma[k][t >= corte ? 0 : 1] += Number(v.value || 0); }
}
const par = (ks: string[]) => ks.reduce((acc, k) => [acc[0] + (soma[k]?.[0] || 0), acc[1] + (soma[k]?.[1] || 0)], [0, 0]);
out.metricas = { ligacoes: par(["CALL_CLICKS"]), rotas: par(["BUSINESS_DIRECTION_REQUESTS"]), site: par(["WEBSITE_CLICKS"]), aparicoes: par(M.slice(3)) };
} catch (e) { out.erro_metricas = (e as Error).message; }
await salva(emp, "gbp", "painel", out);
return out;
}
async function gbpResponder(emp: any, id: string, texto: string) {
const g = await linha(emp);
if (!g?.local) return { erro: "Conecte o Perfil da Empresa no Google primeiro." };
const t = String(texto || "").trim();
if (t.length < 2 || t.length > 4000) return { erro: "A resposta precisa ter entre 2 e 4.000 caracteres." };
if (!String(id || "").startsWith(`${g.conta}/${g.local}/reviews/`)) return { erro: "Avaliação não encontrada nesta loja." };
try {
const tok = await tokenGBP(g.refresh_token);
const r = await fetch(`https://mybusiness.googleapis.com/v4/${id}/reply`, { method: "PUT", signal: tempo(15000), headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ comment: t }) });
const j = await r.json().catch(() => ({}));
if (!r.ok) return { erro: erroGoogle(j, r.status) };
await db.from("analises").delete().eq("empresa_id", emp.id).eq("tipo", "gbp").eq("chave", "painel");
return { ok: true };
} catch (e) { return { erro: (e as Error).message }; }
}
async function gbpDesconectar(emp: any) {
const g = await linha(emp);
if (g?.refresh_token) await fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(g.refresh_token), { method: "POST", signal: tempo(8000) }).catch(() => {});
await db.from("google_contas").delete().eq("empresa_id", emp.id);
await db.from("analises").delete().eq("empresa_id", emp.id).eq("tipo", "gbp");
return { ok: true };
}

return { lerMercadoLivre, mudouPrecos, textosPrecos, cidadeIBGE, gbpLink, gbpConectar, gbpStatus, gbpEscolher, gbpPainel, gbpResponder, gbpDesconectar };
}

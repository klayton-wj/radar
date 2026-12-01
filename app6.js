/* ======================================================================
   Radar · etapa 18
   Preços das concorrentes (site e Mercado Livre), Perfil da Empresa no
   Google, população da cidade (IBGE) e CNPJ no cadastro (BrasilAPI).
   Vem depois do app5.js e é quem liga o app.
   ====================================================================== */
const R6={o:{},gbp:null,resp:{},cnpj:''};
R6.reais=v=>'R$ '+Number(v||0).toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
R6.mil=n=>Number(n||0).toLocaleString('pt-BR');

/* ======================================================================
   1) PREÇOS NA PÁGINA DA CONCORRENTE
   ====================================================================== */
R6.linhaPreco=q=>'<div class="r6mud"><span class="r6f">'+(q.foto?'<img src="'+escI(q.foto)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span><span class="fl" style="min-width:0"><b class="r5clamp">'+esc(q.nome)+'</b><span class="sm" style="display:block">'+(q.origem==='mercadolivre'?'Mercado Livre':'Site')+' · de <s>'+R6.reais(q.de)+'</s> para <b style="color:var(--ink)">'+R6.reais(q.para)+'</b></span></span><span class="r6pct '+(q.pct<0?'baixa':'alta')+'">'+(q.pct>0?'+':'')+q.pct+'%</span></div>';
R6.blocoPrecos=function(c){const d=V(c),ml=d.mercadolivre,pr=d.precos||{},qs=pr.quedas||[],as=pr.altas||[];let h='';
 if(qs.length||as.length)h+='<div class="card r6pre"><b class="r5num-t"><i class=ri-tag></i> Preços que mudaram</b>'+qs.concat(as).slice(0,6).map(R6.linhaPreco).join('')+
  explica('são produtos que ela vendia mais caro ou mais barato na leitura anterior do Radar. Quando ela baixa o preço de algo que você também vende, em vez de entrar em guerra de preço, responda com uma condição sua: brinde, frete ou desconto na 2ª peça.')+'</div>';
 if(ml&&ml.ok){const f=ml.faixa_precos;
  h+='<div class="card r6pre"><div class="row" style="gap:8px;flex-wrap:wrap"><b class="r5num-t fl"><i class=ri-cart></i> Mercado Livre'+(ml.vendedor&&ml.vendedor.apelido?' · '+esc(ml.vendedor.apelido):'')+'</b><span class="sm">'+R6.mil(ml.total)+' anúncios ativos</span></div>'+
  '<div class="ixn"><span><b>'+(f?R6.reais(f.mediana):'—')+'</b><small>preço típico</small></span><span><b>'+R6.mil(ml.em_promocao)+'</b><small>com desconto</small></span><span><b>'+R6.mil(ml.frete_gratis)+'</b><small>com frete grátis</small></span></div>'+
  '<div class="r6prods">'+(ml.produtos||[]).slice(0,6).map(p=>'<a class="r6prod" href="'+escU(p.link)+'" target="_blank" rel="noopener"><span class="r6f g">'+(p.foto?'<img src="'+escI(p.foto)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span><span class="sm r5clamp" style="color:var(--ink)">'+esc(p.nome)+'</span><b>'+R6.reais(p.preco)+'</b>'+(p.de?'<s class="sm">'+R6.reais(p.de)+'</s>':'')+(p.frete_gratis?'<span class="sm" style="color:#15803d;font-weight:700">Frete grátis</span>':'')+'</a>').join('')+'</div>'+
  explica('o preço típico é o do meio da vitrine dela no Mercado Livre: metade dos anúncios custa menos que isso. Lá, o comprador compara preço, frete grátis e desconto lado a lado. Se ela tem muito frete grátis e você não, é por aí que ela ganha a venda.')+'</div>'}
 else if(ml&&ml.erro)h+='<div class="note r6pre"><b>Mercado Livre:</b> '+esc(ml.erro)+'</div>';
 else if(c.ml)h+='<p class="sm r6dica"><i class=ri-cart></i> Os anúncios dela no Mercado Livre aparecem na próxima leitura do Radar.</p>';
 else if(CLOUD)h+='<p class="sm r6dica"><i class=ri-cart></i> Ela vende no Mercado Livre? <button class="lnk" data-edit="'+c.id+'">Informe a loja dela</button> e o Radar avisa quando ela mudar um preço.</p>';
 return h};
R6.o.renderConcCloud=renderConcCloud;
renderConcCloud=function(c){const h=R6.o.renderConcCloud(c),x=R6.blocoPrecos(c);return x?h.replace('<div class="tabs" role="tablist">',x+'<div class="tabs" role="tablist">'):h};

/* ======================================================================
   2) PERFIL DA EMPRESA NO GOOGLE (dentro de Avaliações)
   ====================================================================== */
R6.carregaGBP=async function(forcar){const emp=EMP_ID;R6.gbp={emp,carregando:1,status:(R6.gbp&&R6.gbp.emp===emp)?R6.gbp.status:null};
 const st=forcar&&R6.gbp.status?R6.gbp.status:await acao('gbp_status');let painel=null;
 if(st&&st.conectado&&!(st.escolher&&st.escolher.length))painel=await acao(forcar?'gbp_atualizar':'gbp_painel');
 if(EMP_ID!==emp)return;R6.gbp={emp,status:st||{},painel};
 if(location.hash==='#planejar')route()};
R6.tiles=function(M){const T=[['ligacoes','ligações','Toques em “Ligar” no seu perfil.'],['rotas','pedidos de rota','Pessoas que pediram o caminho até a loja.'],['site','cliques no site','Quem saiu do Google para o seu site.'],['aparicoes','vezes que a loja apareceu','Em buscas e no mapa do Google.']];
 return '<div class="mes-g">'+T.map(([k,rot,ex])=>{const v=(M[k]||[0,0]),a=v[0],b=v[1],d=b?Math.round((a/b-1)*100):null;
  return '<div class="mt"><b>'+R6.mil(a)+'</b><span class="mt-l">'+rot+'</span>'+(d==null?'':'<span class="sm" style="font-weight:800;color:'+(d>=0?'#15803d':'#B42318')+'">'+(d>=0?'+':'')+d+'% contra os 28 dias anteriores</span>')+'<span class="sm">'+ex+'</span></div>'}).join('')+'</div>'};
R6.blocoGBP=function(){if(!CLOUD||!temR('avaliacoes'))return '';
 if(!R6.gbp||R6.gbp.emp!==EMP_ID){setTimeout(R6.carregaGBP,0);R6.gbp={emp:EMP_ID,carregando:1}}
 const G=R6.gbp,st=G.status,P=G.painel;
 const topo=(sub,dir)=>'<div class="row" style="gap:10px;flex-wrap:wrap"><span class="h3i" style="background:#E8F0FE;color:#1A73E8"><i class=ri-pin></i></span><div class="fl" style="min-width:min(100%,14em)"><b style="font-size:18px">Seu Perfil no Google</b><span class="sm" style="display:block">'+sub+'</span></div>'+(dir||'')+'</div>';
 if(G.carregando&&!st)return '<div class="card r6gbp">'+topo('Carregando…')+'<div class="mes-g">'+'<div class="mt skel"></div>'.repeat(4)+'</div></div>';
 if(!st||!st.ativo)return '';
 if(!st.conectado)return '<div class="card r6gbp">'+topo('O perfil que aparece no Google e no Maps quando procuram a sua loja.')+
  '<ul class="r6lista"><li>Responda as avaliações daqui, com a resposta escrita pela IA</li><li>Veja quantas pessoas ligaram, pediram rota ou clicaram no seu site</li></ul>'+
  '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-r6="gbp-conectar"><i class=ri-pin></i> Conectar com o Google</button></div><p class="sm">Você entra com a conta do Google que administra a loja. O Radar não publica nada sem você tocar em publicar.</p></div>';
 if(st.escolher&&st.escolher.length)return '<div class="card r6gbp">'+topo('Qual destas lojas é a '+esc(conta.emp.fantasia)+'?')+st.escolher.map(x=>'<button class="card r6esc" data-r6="gbp-escolher" data-i="'+x.i+'"><b>'+esc(x.nome)+'</b><span class="sm">'+esc([x.endereco,x.cidade].filter(Boolean).join(' · '))+'</span></button>').join('')+'</div>';
 const acoes='<div class="row" style="gap:6px"><button class="btn sec sm" data-r6="gbp-atualizar">'+ic('refresh',14)+'Atualizar</button><button class="btn sec sm" data-r6="gbp-sair">Desconectar</button></div>';
 if(!P)return '<div class="card r6gbp">'+topo('Conectado: '+esc(st.local_nome||''),acoes)+'<div class="mes-g">'+'<div class="mt skel"></div>'.repeat(4)+'</div></div>';
 let h='<div class="card r6gbp">'+topo('Conectado: '+esc(P.local_nome||st.local_nome||'')+(P.nota!=null?' · nota '+String(P.nota).replace('.',',')+' com '+R6.mil(P.total)+' avaliações':''),acoes);
 if(P.erro)return h+'<div class="note">'+esc(P.erro)+'</div></div>';
 if(P.metricas)h+=R6.tiles(P.metricas)+explica('comparamos os últimos 28 dias com os 28 anteriores. Ligações e pedidos de rota são clientes quase prontos para comprar. Se caírem, mantenha fotos, horário e telefone atualizados e peça avaliação às clientes satisfeitas.');
 else if(P.erro_metricas)h+='<div class="note">'+esc(P.erro_metricas)+'</div>';
 const R=P.avaliacoes||[];
 if(R.length){const sem=R.filter(v=>!v.resposta).length;
  h+='<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px"><b class="fl">Avaliações recentes</b>'+(sem?'<span class="sf-tag amarelo">'+sem+' sem resposta</span>':'<span class="sf-tag verde">Todas respondidas</span>')+'</div>'+
  (sem?explica('responder mostra para quem está escolhendo onde comprar que a loja se importa. Responda as negativas com calma e ofereça resolver no privado.'):'')+
  R.map((v,i)=>{const r=R6.resp[v.id];return '<div class="leg r6rev"><div class="row" style="gap:6px"><b class="fl">'+esc(v.autor)+'</b><span class="r6est" aria-label="'+v.nota+' estrelas">'+'<i class=ri-star></i>'.repeat(Math.max(1,Math.min(5,v.nota||0)))+'</span></div>'+
   '<span class="sm" style="color:var(--ink)">'+esc(v.texto||'(sem texto)')+'</span><span class="sm">'+(v.quando?new Date(v.quando).toLocaleDateString('pt-BR'):'')+'</span>'+
   (v.resposta?'<div class="note" style="background:#f0fdf4;border-color:#bbf7d0;color:#14532d"><b>Sua resposta:</b> '+esc(v.resposta)+'</div>':
   (r!=null?'<textarea id="r6t'+i+'" rows="4" maxlength="4000" aria-label="Resposta para '+esc(v.autor)+'">'+esc(r)+'</textarea><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn pri sm" data-r6="gbp-publicar" data-i="'+i+'">Publicar no Google</button><button class="btn sec sm" data-r6="gbp-ia" data-i="'+i+'">Escrever outra</button></div>'
   :'<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sec sm" data-r6="gbp-ia" data-i="'+i+'">'+ic('spark',14)+'Escrever resposta com IA</button><button class="btn sec sm" data-r6="gbp-manual" data-i="'+i+'">Escrever sem IA</button></div>'))+'</div>'}).join('')}
 else if(P.erro_avaliacoes)h+='<div class="note">'+esc(P.erro_avaliacoes)+'</div>';
 else h+='<p class="sm">Ainda não há avaliações no seu perfil do Google.</p>';
 return h+'</div>'};
R6.o.renderAvaliacoes=renderAvaliacoes;
renderAvaliacoes=function(){let h=R6.o.renderAvaliacoes();if(!temR('avaliacoes')||!CLOUD)return h;const card=R6.blocoGBP();if(!card)return h;
 const P=R6.gbp&&R6.gbp.painel;if(P&&(P.avaliacoes||[]).length){const a='<div class="card" style="display:grid;gap:10px;margin-top:12px"><b style="font-size:18px">Suas avaliações recentes</b>',i=h.indexOf(a);if(i>=0)h=h.slice(0,i)}
 const fim=h.indexOf('</button></div>');return fim>=0?h.slice(0,fim+15)+card+h.slice(fim+15):card+h};

/* ======================================================================
   3) IBGE NO ÍNDICE DO NICHO
   ====================================================================== */
R6.o.blocoIndice=blocoIndice;
blocoIndice=function(){let h=R6.o.blocoIndice();const I=pl.indice,C=I&&!I.erro&&I.cidade;if(!C||!C.populacao)return h;
 const bloco='<div class="ixl"><b>Sua cidade</b><div class="ixn"><span><b>'+R6.mil(C.populacao)+'</b><small>moradores em '+esc(C.nome)+' ('+esc(C.uf)+')</small></span>'+(C.lojas_ramo?'<span><b>'+R6.mil(C.lojas_ramo)+'</b><small>lojas do seu ramo no Radar aí</small></span>':'')+'</div>'+
  explica('é quanta gente mora na sua cidade, pela estimativa do IBGE'+(C.ano?' de '+C.ano:'')+'. Serve para ter noção do tamanho do público perto de você.'+(C.lojas_ramo?' As lojas do seu ramo que o Radar acompanha aí disputam essas mesmas clientes.':'')+' Em cidade grande, aparecer no Google Maps e postar com frequência ajuda a ser lembrada por quem mora perto.','O que significa:')+'</div>';
 const a='<p class="sm">Loja típica = ';return h.indexOf(a)>=0?h.replace(a,bloco+a):h};

/* ======================================================================
   4) CNPJ NO CADASTRO (BrasilAPI)
   ====================================================================== */
R6.CNAE=[[/vestu[aá]rio|roupa|confec/i,null],[/cal[cç]ad/i,'Calçados'],[/joalheria|joias|bijuteria|relojoaria/i,'Joias e semijoias'],[/[oó]tic/i,'Óticas'],[/cosm[eé]tic|perfumaria|higiene pessoal/i,'Cosméticos e perfumaria'],
 [/cabeleireir|manicure|est[eé]tica|beleza/i,'Salão de beleza e estética'],[/farmac|drogaria/i,'Farmácia e drogaria'],[/restaurante/i,'Restaurante'],[/lanchonete|hamb[uú]rguer/i,'Lanchonete e hamburgueria'],
 [/padaria|confeitaria/i,'Cafeteria e padaria'],[/sorvete/i,'Açaí e sorveteria'],[/supermercado|mercearia|minimercado/i,'Mercado e mercearia'],[/hortifruti|frutas|verduras/i,'Hortifrúti'],[/a[cç]ougue/i,'Açougue e frios'],
 [/bebidas/i,'Bebidas e adega'],[/m[oó]veis/i,'Móveis'],[/material de constru|ferragens/i,'Material de construção'],[/flores|plantas|floricultura/i,'Jardinagem e flores'],[/telefon|celular/i,'Celulares e acessórios'],[/inform[aá]tica|computador/i,'Informática']];
R6.campoCNPJ=function(){const f=$('fCad');if(!f||$('eCnpj')||!$('eFantasia'))return;const e=draft.emp||{};
 const w=document.createElement('label');w.className='f';w.htmlFor='eCnpj';
 w.innerHTML='<span>CNPJ da loja <span class="sm">(opcional)</span></span><input id="eCnpj" inputmode="numeric" autocomplete="off" maxlength="18" placeholder="00.000.000/0000-00" value="'+esc(e.cnpj?mask.cnpj(e.cnpj):'')+'"><small class="sm" id="m_eCnpj" style="display:block;margin-top:4px">Se a loja tiver CNPJ, preenchemos o nome e o ramo para você.</small>';
 const ref=f.querySelector('.upl')||f.firstChild;ref.parentNode.insertBefore(w,ref.nextSibling);
 const inp=$('eCnpj'),msg=$('m_eCnpj');
 inp.addEventListener('input',async()=>{inp.value=mask.cnpj(inp.value);const d=dig(inp.value);draft.emp=draft.emp||{};
  if(d.length<14){draft.emp.cnpj='';msg.textContent='Se a loja tiver CNPJ, preenchemos o nome e o ramo para você.';msg.style.color='';return}
  if(!cnpjOk(d)){msg.textContent='Esse CNPJ não é válido. Confira os números.';msg.style.color='#B42318';draft.emp.cnpj='';return}
  if(R6.cnpj===d)return;R6.cnpj=d;draft.emp.cnpj=d;msg.textContent='Buscando na Receita…';msg.style.color='';
  try{const r=await fetch('https://brasilapi.com.br/api/cnpj/v1/'+d,{signal:AbortSignal.timeout?AbortSignal.timeout(9000):undefined});if(!r.ok)throw 0;const j=await r.json();if(dig(inp.value)!==d)return;
   draft.emp.razao=j.razao_social||'';const fan=$('eFantasia');
   if(fan&&!fan.value.trim()){const n=(j.nome_fantasia||j.razao_social||'').toLowerCase().replace(/(^|\s)\S/g,x=>x.toUpperCase());fan.value=n;fan.dispatchEvent(new Event('input',{bubbles:true}))}
   const cn=String(j.cnae_fiscal_descricao||''),sel=$('eSeg');let nicho=null;R6.CNAE.some(([re,n])=>{if(re.test(cn)){nicho=n;return true}return false});
   if(sel&&!sel.value&&nicho&&[...sel.options].some(o=>o.value===nicho||o.text===nicho)){sel.value=nicho;sel.dispatchEvent(new Event('change',{bubbles:true}))}
   if(/internet|correio|televenda/i.test(cn)){const m=document.querySelector('input[name=eModo][value=online]');if(m&&!document.querySelector('input[name=eModo]:checked')){m.checked=true;m.dispatchEvent(new Event('change',{bubbles:true}))}}
   const sit=String(j.descricao_situacao_cadastral||'').toUpperCase();
   msg.innerHTML='Achamos: <b style="color:var(--ink)">'+esc(j.razao_social||'')+'</b>'+(sit&&sit!=='ATIVA'?' · <b style="color:#B42318">situação '+esc(sit.toLowerCase())+' na Receita</b>':'')+(cn?' · '+esc(cn.toLowerCase()):'');
   try{DB.set('draft',draft)}catch(e){}}
  catch(e){msg.textContent='Não conseguimos consultar o CNPJ agora. Preencha os dados à mão, sem problema.'}})};
R6.o.renderCadastro=renderCadastro;
renderCadastro=function(){const r=R6.o.renderCadastro.apply(this,arguments);try{if(draft&&draft.passo===2)R6.campoCNPJ()}catch(e){}return r};

/* ======================================================================
   EVENTOS, VOLTA DO GOOGLE E LIGAR O APP
   ====================================================================== */
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-r6]');if(!t)return;e.preventDefault();const a=t.dataset.r6,P=R6.gbp&&R6.gbp.painel,v=P&&P.avaliacoes&&P.avaliacoes[+t.dataset.i];
 if(a==='gbp-conectar'){t.disabled=true;const r=await acao('gbp_link');t.disabled=false;if(r&&r.url)location.href=r.url;else toast((r&&r.erro)||'Não foi possível abrir o Google agora.');return}
 if(a==='gbp-escolher'){const r=await acao('gbp_escolher',{i:+t.dataset.i});if(r&&r.erro){toast(r.erro);return}toast('Pronto! Perfil do Google conectado.');R6.carregaGBP();return}
 if(a==='gbp-atualizar'){t.disabled=true;await R6.carregaGBP(true);return}
 if(a==='gbp-sair'){if(!confirm('Desconectar o seu Perfil do Google do Radar?'))return;await acao('gbp_desconectar');R6.gbp=null;toast('Perfil do Google desconectado.');route();return}
 if(a==='gbp-manual'&&v){R6.resp[v.id]='';route();setTimeout(()=>{const x=$('r6t'+t.dataset.i);if(x)x.focus()},50);return}
 if(a==='gbp-ia'&&v){t.disabled=true;t.textContent='Escrevendo…';const r=await acao('responder',{avaliacao:{nota:v.nota,autor:v.autor,texto:v.texto}});if(r&&r.erro){toast(r.erro);t.disabled=false;return}R6.resp[v.id]=r.texto||'';route();return}
 if(a==='gbp-publicar'&&v){const x=$('r6t'+t.dataset.i),txt=x?x.value.trim():'';if(txt.length<2){toast('Escreva a resposta antes de publicar.');return}t.disabled=true;t.textContent='Publicando…';
  const r=await acao('gbp_responder',{id:v.id,texto:txt});if(r&&r.erro){toast(r.erro);t.disabled=false;t.textContent='Publicar no Google';return}v.resposta=txt;delete R6.resp[v.id];toast('Resposta publicada no Google.');route();return}
});
R6.voltaGoogle=async function(){let d=null;try{d=JSON.parse(sessionStorage.getItem('radar_gbp')||'null');sessionStorage.removeItem('radar_gbp')}catch(e){}if(!d)return;
 plTab='avaliacoes';if(location.hash!=='#planejar')location.hash='planejar';
 if(d.erro||!d.code){toast('A conexão com o Google foi cancelada.');return}
 toast('Conectando o seu Perfil do Google…');const r=await acao('gbp_conectar',{code:d.code,state:d.state});
 if(r&&r.erro){toast(r.erro);return}toast(r&&r.locais&&r.locais.length?'Conectado! Agora escolha qual é a sua loja.':'Pronto! Perfil do Google conectado.');R6.gbp=null;route()};
R6.o.carregar=carregar;
carregar=async function(){const r=await R6.o.carregar.apply(this,arguments);if(r===true){R6.gbp=null;setTimeout(R6.voltaGoogle,300)}return r};

/* textos novos e ícone de preço nos avisos */
window.RADAR_OK6=1;
window.RADAR_OK=window.RADAR_OK1&&window.RADAR_OK2&&window.RADAR_OK3&&window.RADAR_OK4&&window.RADAR_OK5?1:0;
if(typeof iniciarRadar==='function')iniciarRadar();

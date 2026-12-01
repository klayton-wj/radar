/* ======================================================================
   Radar · etapa 17
   Tela Hoje, números sempre explicados, sugestões de concorrentes,
   resumo do dia, teste grátis do Pro, ajuda e instalação no celular.
   Este arquivo vem depois do app4.js e troca algumas telas antigas.
   ====================================================================== */
const R5={o:{},sug:{emp:null,t:0,res:null},sugL:[],mes:null,bip:null,marcaRodando:0,
 WA:'5511925380110',
 get(k){try{return localStorage.getItem('radar5_'+((typeof PERFIL!=='undefined'&&PERFIL&&PERFIL.id)||'x')+'_'+k)}catch(e){return null}},
 set(k,v){try{localStorage.setItem('radar5_'+((typeof PERFIL!=='undefined'&&PERFIL&&PERFIL.id)||'x')+'_'+k,String(v))}catch(e){}},
 flag(k,v){if(v!==undefined)R5.set(k,v?1:0);return R5.get(k)==='1'},
 n1(x){x=+x||0;return String(Math.round(x*10)/10).replace('.',',')},
 media(a){a=a.filter(x=>typeof x==='number'&&isFinite(x));return a.length?a.reduce((s,x)=>s+x,0)/a.length:null},
 ha(t){if(!t)return '';const m=Math.max(0,Math.round((Date.now()-t)/6e4));if(m<2)return 'agora há pouco';if(m<60)return 'há '+m+' min';const h=Math.round(m/60);if(h<24)return 'há '+h+' h';const d=Math.round(h/24);return 'há '+d+(d>1?' dias':' dia')},
 freq(h){h=+h||24;if(h<24){const n=Math.round(24/h);return n+(n>1?' vezes':' vez')+' por dia'}if(h===24)return '1 vez por dia';if(h>=168)return '1 vez por semana';return 'a cada '+Math.round(h/24)+' dias'},
 DIAS:['domingo','segunda','terça','quarta','quinta','sexta','sábado'],
 DIASP:['aos domingos','às segundas','às terças','às quartas','às quintas','às sextas','aos sábados'],
 FAIXAS:['da meia-noite às 3h','das 3h às 6h','das 6h às 9h','das 9h ao meio-dia','do meio-dia às 15h','das 15h às 18h','das 18h às 21h','das 21h à meia-noite']
};

/* ---------- ajudas usadas também pelos outros arquivos ---------- */
function explica(txt,tit){return '<div class="explica"><i class=ri-info></i><p><b>'+(tit||'O que isso quer dizer:')+'</b> '+txt+'</p></div>'}
function ultimaOlhada(c){const t=c&&(typeof CLOUD!=='undefined'&&CLOUD?(c.v?(c.vEm||c.check):0):(c.check||c.vEm));return t?'Última olhada '+R5.ha(t):'Aguardando a primeira olhada'}
function emTeste(){if(typeof PERFIL==='undefined'||!PERFIL||!PERFIL.teste_ate)return false;if(Date.parse(PERFIL.teste_ate)<=Date.now())return false;
 const pago=ASSIN&&ASSIN.status==='ativa'&&(!ASSIN.valido_ate||Date.parse(ASSIN.valido_ate)>Date.now())&&ASSIN.plano&&ASSIN.plano!=='gratis';return !pago}
function dataTeste(){return PERFIL&&PERFIL.teste_ate?new Date(PERFIL.teste_ate).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):''}
function diasTeste(){return PERFIL&&PERFIL.teste_ate?Math.max(0,Math.ceil((Date.parse(PERFIL.teste_ate)-Date.now())/864e5)):0}

/* ---------- ícones novos (traço) ---------- */
Object.assign(P,{info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 chart:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17v.5"/>',
 whats:'<path d="M3 21l1.6-4.6A9 9 0 1 1 8 19.6z"/><path d="M9 9.5c.3 2 2.2 4.2 4.6 5l1.4-1.3 2 1-.5 1.6c-3.2.6-7.6-3.3-8-6.8L10 8l1 2z"/>',
 pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>'});

/* ---------- nomes mais claros ---------- */
Object.assign(NOME_RECURSO,{resumo_diario:'Resumo do dia',alertas:'Avisos na hora',whatsapp:'Avisos no WhatsApp',indice:'Índice do nicho',gerador:'Criar com IA'});
R5.REC=[['alertas','Aviso na hora quando uma concorrente lança promoção ou um post dela bomba'],['whatsapp','Avisos também no seu WhatsApp'],['calendario','Semana de posts planejada pela IA'],
 ['avaliacoes','Sua nota no Google comparada com a delas'],['campanhas','Campanhas prontas para as datas do comércio'],['inspiracoes','Posts que bombaram nelas, reescritos para você'],
 ['indice','Índice do nicho: você comparada ao seu ramo'],['perfil','Raio-X do seu Instagram'],['graficos','Gráficos de evolução'],['relatorio','Relatório da loja'],['pdf','Relatório em PDF'],
 ['relatorio_mensal','Relatório do mês por e-mail'],['aprovacao','Seu cliente aprova os posts por um link'],['marca_branca','Relatório com a marca da sua agência']];

/* lista de vantagens de cada plano, falando de resultado */
function beneficiosPlano(p){const L=[],q=x=>'<b>'+x+'</b>';const ord=(PLANOS||[]).slice().sort((a,b)=>a.ordem-b.ordem),k=ord.findIndex(x=>x.id===p.id),ant=p.preco>0&&k>0?ord[k-1]:null;
 const rec=p.recursos||[],recAnt=ant?(ant.recursos||[]):[];
 if(ant&&ant.preco>0)L.push('Tudo do plano '+esc(ant.nome)+', e mais:');
 L.push(q(p.max_concorrentes)+' concorrente'+(p.max_concorrentes>1?'s':'')+(p.max_lojas>1?' por loja':'')+' no radar');
 if(p.max_lojas>1)L.push(q(p.max_lojas)+' lojas (ideal para agências)');
 L.push('O Radar olha '+q(R5.freq(p.intervalo_horas)));
 L.push(q(p.ia_mes)+' criações com IA por mês');
 L.push(rec.includes('resumo_diario')?'Resumo do dia às 8h no WhatsApp ou e-mail':'Resumo da semana por e-mail');
 R5.REC.forEach(([r,t])=>{if(rec.includes(r)&&!(ant&&ant.preco>0&&recAnt.includes(r)))L.push(t)});
 return L}

/* ======================================================================
   TELA HOJE
   ====================================================================== */
R5.eventos=function(){const evs=[];conc.forEach(c=>{const ia=resumoIA(c,null),g=IG(c),s=SITE(c);
  (ia.mudancas||[]).slice(0,2).forEach(m=>evs.push(['spark','#D62976',c,m]));
  if(g&&g.posts.length){const top=g.posts.slice(0,12).slice().sort((a,b)=>(b.vezes_media||0)-(a.vezes_media||0))[0];if(top&&top.vezes_media>=1.5)evs.push(['flame','#E0457F',c,(top.tipo||'Post')+' com '+R5.n1(top.vezes_media)+'x o engajamento normal dela: "'+(top.legenda||'').slice(0,70)+'"'])}
  if(s&&s.promocoes.length)evs.push(['tag','#7B3FC4',c,'Promoção no site: '+s.promocoes[0]]);
  if(ia.real&&!ia.mudancas.length&&ia.resumo)evs.push(['spark','#9B3FD0',c,ia.resumo])});return evs};
R5.evHTML=(e,i)=>'<a href="#c/'+e[2].id+'" class="ev" style="--i:'+i+';text-decoration:none"><span class="ib" style="background:'+e[1]+'">'+ic(e[0])+'</span><span class="fl" style="min-width:0"><b style="font-size:14px">'+esc(e[2].nome)+'</b><span class="sm r5clamp" style="display:block">'+esc(e[3])+'</span></span></a>';

R5.melhorHoje=function(){const agBR=new Date(Date.now()-3*36e5),hNow=agBR.getUTCHours();let r=R5.melhorDia(agBR.getUTCDay(),hNow);if(r)return r;r=R5.melhorDia((agBR.getUTCDay()+1)%7,-1);if(r)r.amanha=1;return r};
R5.melhorDia=function(hoje,hNow){const cel=R5.FAIXAS.map(()=>({n:0,s:0}));const ps=[];
 conc.forEach(c=>{const g=IG(c);if(g)g.posts.forEach(p=>ps.push(p))});const eu=pl.perfil&&pl.perfil.meu;if(eu&&eu.posts)eu.posts.forEach(p=>ps.push(p));
 ps.forEach(p=>{const t=Date.parse(p.data);if(!t)return;const br=new Date(t-3*36e5);if(br.getUTCDay()!==hoje)return;const c=cel[Math.floor(br.getUTCHours()/3)];c.n++;c.s+=(p.vezes_media||1)});
 let b=null;cel.forEach((c,j)=>{if(c.n>=2&&j*3+3>hNow){const v=c.s/c.n;if(!b||v>b.v)b={v,j,n:c.n}}});return b?{dia:hoje,j:b.j,v:b.v,n:b.n}:null};

R5.olhada=function(){const ts=conc.filter(c=>!c.pausada&&c.v).map(c=>c.vEm||c.check||0).filter(Boolean);const t=ts.length?Math.max(...ts):0;
 return '<div class="timer"><span class="dot"></span><span><b>'+(t?'Última olhada '+R5.ha(t):'Primeira olhada em andamento')+'</b><span class="sm" style="display:block">O Radar olha sozinho, '+R5.freq(PLANO.intervalo_horas)+'</span></span></div>'};

R5.bannerTeste=function(){if(emTeste()){const d=diasTeste();return '<div class="card trial"><span class="tr-ic"><i class=ri-gift></i></span><div class="fl" style="min-width:min(100%,14em)"><b>Teste grátis do Pro: '+(d<=1?'hoje é o último dia':'faltam '+d+' dias')+'</b><span class="sm" style="display:block">Use tudo à vontade até '+dataTeste()+'. Depois, a conta volta para o Grátis sem apagar nada, a não ser que você assine um plano.</span></div><a class="btn sec sm" href="#planos">Ver planos</a></div>'}
 if(PERFIL&&PERFIL.teste_ate&&PLANO.id==='gratis'&&Date.now()-Date.parse(PERFIL.teste_ate)<14*864e5)return '<div class="card trial fim"><span class="tr-ic"><i class=ri-clock></i></span><div class="fl" style="min-width:min(100%,14em)"><b>Seu teste do Pro terminou</b><span class="sm" style="display:block">Sua conta voltou para o Grátis. Nada foi apagado: as concorrentes acima do limite ficam pausadas até você ter vaga.</span></div><a class="btn pri sm" href="#planos">Continuar com o Pro</a></div>';
 return ''};

R5.passos=function(){if(!PERFIL||R5.flag('passos_ok'))return '';
 const it=[[conc.length>0,'Coloque uma concorrente no radar','<button class="btn sec sm" data-act="add">Adicionar</button>'],
  [!!(pl.perfil&&!pl.perfil.erro),'Faça o Raio-X do seu Instagram','<a class="btn sec sm" href="#perfil">Fazer agora</a>'],
  [R5.flag('criou')||USO_IA>=2,'Crie seu primeiro post com IA','<a class="btn sec sm" href="#planejar" data-gotab="criar">Criar</a>'],
  [R5.instalado(),'Coloque o Radar na tela do celular','<button class="btn sec sm" data-r5="instalar">Como fazer</button>']];
 const feitos=it.filter(x=>x[0]).length;if(feitos===it.length)return '';
 return '<div class="card r5chk"><div class="row" style="gap:8px;flex-wrap:wrap"><b class="fl" style="font-size:17px">Primeiros passos</b><span class="sm">'+feitos+' de '+it.length+'</span><button class="lnk" data-r5="ocultapassos">Ocultar</button></div><div class="bar" style="margin:4px 0 6px"><i data-w="'+Math.round(feitos/it.length*100)+'" style="background:var(--ig2)"></i></div>'+
  it.map(x=>'<div class="r5chk-i'+(x[0]?' ok':'')+'"><span class="r5chk-b" aria-hidden="true">'+(x[0]?ic('check',14):'')+'</span><span class="fl">'+x[1]+(x[0]?'<span class="sr"> (feito)</span>':'')+'</span>'+(x[0]?'':x[2])+'</div>').join('')+'</div>'};

R5.top3=function(evs){const out=[],vistos=new Set();evs.forEach(e=>{if(out.length<3&&!vistos.has(e[2].id)){out.push(e);vistos.add(e[2].id)}});evs.forEach(e=>{if(out.length<3&&!out.includes(e))out.push(e)});return out};
R5.mudou=function(evs){return '<div class="card h3"><div class="h3t"><span class="h3i" style="background:#FCE7F1;color:#C2185B"><i class=ri-spark></i></span><b>O que mudou</b></div>'+
 (evs.length?'<div class="feed">'+R5.top3(evs).map(R5.evHTML).join('')+'</div>'+(evs.length>3?'<a class="lnk" href="#todas" data-r5="feed" style="align-self:flex-start">Ver tudo ('+evs.length+')</a>':'')
 :'<p class="sm">Nada novo nas concorrentes desde a última olhada. Quando uma delas lançar promoção, mudar o site ou tiver um post que bombou, aparece aqui.</p>')+'</div>'};

R5.fazer=function(sg,sgR){const b=R5.melhorHoje();
 return '<div class="card h3 ai"><div class="h3t"><span class="h3i" style="background:#F1E7FB;color:#7B3FC4"><i class=ri-target></i></span><b>O que fazer hoje</b></div>'+
 (sgR?'<b class="h3big">'+esc(sgR[0])+'</b><p class="sm r5clamp4" style="color:var(--ink)">'+esc(sgR[1])+'</p><a class="lnk" href="#c/'+sg.id+'" data-r5ctab="rebater" style="align-self:flex-start">Ver o plano completo</a>'
 :'<p class="sm">Assim que a IA analisar suas concorrentes, a melhor ação do dia aparece aqui.</p>')+
 (b?'<div class="h3hora"><i class=ri-clock></i><span><b>Melhor horário para postar '+(b.amanha?'amanhã ('+R5.DIAS[b.dia]+')':'hoje')+': '+R5.FAIXAS[b.j]+'</b><span class="sm" style="display:block">'+R5.DIASP[b.dia][0].toUpperCase()+R5.DIASP[b.dia].slice(1)+', os posts publicados nesse horário tiveram '+R5.n1(b.v)+'x o engajamento normal (com base em '+b.n+' posts do seu ramo).</span></span></div>':'')+'</div>'};

R5.criarCard=function(sg){const pode=temR('gerador');let idd=null;conc.some(c=>{const ia=resumoIA(c,null);if(ia.ideia&&ia.ideia.titulo){idd=ia.ideia;return true}return false});
 return '<div class="card h3"><div class="h3t"><span class="h3i" style="background:#FDEBF3;color:#D62976"><i class=ri-pen></i></span><b>Criar agora</b></div><p class="sm">A IA escreve o post no jeito da sua marca, usando o que deu certo nas concorrentes. Você só revisa e publica.</p>'+(idd?'<div class="h3idea"><span class="lbl">Ideia pronta</span><b>'+esc(idd.titulo)+'</b><span class="sm">'+esc([idd.formato,idd.porque].filter(Boolean).join(' · '))+'</span></div>':'')+
 '<div class="h3acts">'+(pode?(sg?'<button class="btn pri" data-rebaterc="'+sg.id+'"><i class=ri-target></i> Criar post de resposta</button>':'')+'<a class="btn '+(sg?'sec':'pri')+'" href="#planejar" data-gotab="criar">'+ic('spark')+'Criar post com IA</a>':'<a class="btn pri" href="#planos">Liberar criação com IA</a>')+'</div></div>'};

R5.semaforo=function(){const ativas=conc.filter(c=>!c.pausada),gs=ativas.map(IG).filter(Boolean);if(!gs.length)return '';const eu=minhaIG();
 let h='<div class="card semaf"><div class="row" style="gap:8px;flex-wrap:wrap"><b class="fl" style="font-size:18px">Você × concorrentes</b><span class="sm">comparado com a média de '+gs.length+' loja'+(gs.length>1?'s':'')+'</span></div>';
 if(!eu)return h+'<div class="note" style="margin-top:10px">Para comparar, o Radar precisa ler o Instagram da sua loja ('+esc(conta.loja.ig||'')+'). Ele precisa ser conta Comercial ou de Criador de conteúdo. <a href="#perfil">Ver Meu Instagram</a></div></div>';
 const linha=(rot,a,b,f,tipo)=>{if(a==null||b==null)return '';let cls;
   if(tipo==='google'){const d=a-b;cls=d>=-0.1?'verde':d>=-0.4?'amarelo':'vermelho'}else{const r=b>0?a/b:(a>0?2:1);cls=r>=0.9?'verde':r>=0.6?'amarelo':'vermelho'}
   const tag={verde:'Bom',amarelo:'Atenção',vermelho:'Abaixo'}[cls],mx=tipo==='google'?5:Math.max(a,b,0.0001);
   return '<div class="sf-row"><div class="sf-h"><b>'+rot+'</b><span class="sf-tag '+cls+'">'+tag+'</span></div>'+
   '<div class="sf-c"><span class="sf-k">Você</span><div class="bar"><i data-w="'+Math.round(a/mx*100)+'" style="background:var(--ig2)"></i></div><b>'+f(a)+'</b></div>'+
   '<div class="sf-c"><span class="sf-k">Elas</span><div class="bar"><i data-w="'+Math.round(b/mx*100)+'" style="background:#B9B2C4"></i></div><b>'+f(b)+'</b></div>'+
   '<p class="sm sf-f">'+R5.fraseSem(tipo,cls,a,b)+'</p></div>'};
 const eng=R5.media(gs.filter(g=>!g.curtidas_ocultas).map(g=>g.engajamento));
 h+=linha('Posts por semana',eu.posts_semana,R5.media(gs.map(g=>g.posts_semana)),R5.n1,'posts')+linha('Engajamento',eu.engajamento,eng,x=>pct(x),'eng')+linha('Seguidores',eu.seguidores,R5.media(gs.map(g=>g.seguidores)),x=>fmt(Math.round(x)),'seg');
 const G=pl.google;if(G&&!G.erro&&G.eu&&G.eu.ok&&G.eu.nota!=null){const ns=(G.conc||[]).filter(c=>c.ok&&c.nota!=null).map(c=>c.nota);const mn=R5.media(ns);if(mn!=null)h+=linha('Nota no Google',G.eu.nota,mn,R5.n1,'google')}
 return h+explica('verde quer dizer que você está igual ou à frente da média delas; amarelo, um pouco atrás; vermelho, bem atrás, e vale agir. Cada linha diz o porquê.','Como ler:')+'</div>'};
R5.fraseSem=function(tipo,cls,a,b){const n=R5.n1;
 if(tipo==='posts'){if(cls==='verde')return a>=b*1.1?'Você posta mais que elas. Isso faz sua loja aparecer mais no feed das clientes.':'Você posta no mesmo ritmo delas. Mantenha a constância.';
  if(!a)return 'Você não postou nos últimos dias. Elas postam '+n(b)+' vezes por semana: o Calendário da semana ajuda a voltar ao ritmo.';
  return cls==='amarelo'?'Você posta um pouco menos que elas. Um post a mais por semana já ajuda a aparecer mais.':'Elas postam '+n(b/a)+' vezes mais que você. Quem posta mais aparece mais para as clientes: use o Calendário da semana.'}
 if(tipo==='eng'){const base='De cada 100 seguidores, cerca de '+n(a)+' curtem ou comentam cada post seu; nelas, '+n(b)+'.';
  return base+(cls==='verde'?' Suas clientes reagem tanto quanto as delas, ou mais.':cls==='amarelo'?' Suas clientes reagem um pouco menos. Teste Reels e perguntas na legenda.':' Suas clientes reagem bem menos. Veja no Raio-X os formatos que funcionam melhor para você.')}
 if(tipo==='seg'){const r=b>0?Math.round(a/b*100):100;return cls==='verde'?'Seu público é do tamanho do delas ou maior.':cls==='amarelo'?'Você tem '+r+'% do público médio delas. Está perto.':'Você tem '+r+'% do público médio delas. Postar com frequência e responder os comentários ajuda a crescer.'}
 if(tipo==='google')return cls==='verde'?'Quem pesquisa no Google vê sua loja tão bem avaliada quanto elas, ou melhor.':cls==='amarelo'?'Sua nota está um pouco abaixo da delas. Peça avaliação às clientes satisfeitas.':'Sua nota está abaixo da delas. Responda as críticas com calma e peça avaliação às clientes satisfeitas.';
 return ''};

/* Seu mês com o Radar (carrega em segundo plano) */
R5.inicioMes=function(){return new Date(Date.now()-30*864e5).toISOString()};
R5.carregaMes=async function(){const emp=EMP_ID,ini=R5.inicioMes();
 try{const r=await sb.from('alertas').select('tipo,criado_em').eq('empresa_id',emp).gte('criado_em',ini).limit(1000);const L=(r&&r.data)||[];
  let seg=null;const c0=conc.find(c=>!c.pausada)||conc[0];if(c0){try{const H=await histConc(c0.id);const M=(H||[]).filter(x=>typeof x.meus==='number'&&x.feita_em>=ini);if(M.length>1)seg=M[M.length-1].meus-M[0].meus}catch(e){}}
  R5.mes={emp,t:Date.now(),avisos:L.filter(a=>/viral|promocao|seguidores|tendencia/.test(a.tipo)).length,promos:L.filter(a=>a.tipo==='promocao').length,seg}}
 catch(e){R5.mes={emp,t:Date.now(),erro:1}}
 const el=$('r5mes');if(el){el.innerHTML=R5.mesTiles();afterRender()}};
R5.mesTiles=function(){const m=R5.mes;if(!m||m.carregando)return '<div class="mes-g">'+'<div class="mt skel"></div>'.repeat(4)+'</div>';
 if(m.erro)return '<p class="sm">Não foi possível carregar o resumo do mês agora.</p>';
 const t=[[m.avisos,'novidades das concorrentes','Coisas que elas fizeram e o Radar te contou, sem você abrir o Instagram delas.'],[m.promos,'promoções delas encontradas','Saber cedo ajuda a responder antes de perder venda.'],
  [USO_IA,'criações com IA','Posts, legendas e artes que a IA fez para você no mês atual.'],[m.seg==null?'—':(m.seg>0?'+':'')+fmt(m.seg),'seus seguidores',m.seg==null?'Aparece depois de alguns dias de leitura do seu Instagram.':'Quanto o seu público mudou nos últimos 30 dias.']];
 return '<div class="mes-g">'+t.map(x=>'<div class="mt"><b>'+(typeof x[0]==='number'?fmt(x[0]):esc(x[0]))+'</b><span class="mt-l">'+x[1]+'</span><span class="sm">'+x[2]+'</span></div>').join('')+'</div>'};
R5.blocoMes=function(){if(!R5.mes||R5.mes.emp!==EMP_ID||Date.now()-R5.mes.t>10*60e3){R5.mes={emp:EMP_ID,t:Date.now(),carregando:1};setTimeout(R5.carregaMes,0)}
 return '<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px"><b class="fl" style="font-size:18px">Seu mês com o Radar</b><span class="sm">últimos 30 dias</span></div><div id="r5mes">'+R5.mesTiles()+'</div></div>'};

R5.dataProx=function(){const pd=proximasDatas(1)[0];return pd&&pd.faltam<=30?'<a href="#planejar" class="card row r5data" data-gotab="datas" style="text-decoration:none;color:inherit"><span class="r5data-i">'+pd.emoji+'</span><span class="fl"><b>Faltam '+pd.faltam+' dias para '+esc(pd.nome)+'</b><span class="sm" style="display:block">Gere a campanha com base no que suas concorrentes estão fazendo.</span></span>'+ic('arrow',22)+'</a>':''};

renderPainelCloud=function(){const tot=conc.length,nome=String(conta.resp.nome||'').split(' ')[0];
 let h='<div class="ph"><div><span class="lbl">Olá, '+esc(nome)+' · <a href="#planos" style="color:inherit;display:inline-block;padding:10px 0">Plano '+esc(PLANO.nome)+(emTeste()?' (teste grátis)':'')+'</a></span><h1>Seu resumo de hoje</h1>'+(LOJAS.length>1?'<span class="sm" style="display:block;margin-top:4px">'+esc(conta.emp.fantasia)+'</span>':'')+'</div>'+(tot?R5.olhada():'')+'</div>';
 h+=R5.bannerTeste()+avisoPausadas()+R5.passos();
 if(!tot)return h+blocoTurbinar()+'<div class="card empty"><span class="ring"><span style="width:70px;height:70px;color:#D62976">'+ic('target',30)+'</span></span><h2 style="font-size:22px">Coloque sua primeira concorrente no radar</h2><p class="mut" style="max-width:44ch">Informe o Instagram dela e o site, se tiver. O Radar olha sozinho, '+R5.freq(PLANO.intervalo_horas)+', e te conta o que mudou e como responder.</p><div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn pri" data-act="add">'+ic('plus')+'Adicionar concorrente</button><button class="btn sec" data-r5="sugerir">'+ic('target')+'Ver sugestões do meu ramo</button></div></div>'+R5.rodape();
 const evs=R5.eventos(),sg=conc.find(c=>resumoIA(c,null).rebater.length),sgR=sg?resumoIA(sg,null).rebater[0]:null;
 h+='<div class="hoje3">'+R5.mudou(evs)+R5.fazer(sg,sgR)+R5.criarCard(sg)+'</div>'+blocoTurbinar()+R5.semaforo()+R5.blocoMes()+R5.dataProx();
 if(evs.length>3)h+='<details class="card r5todas" id="todas"><summary><b>Tudo o que aconteceu</b> <span class="sm">('+evs.length+')</span></summary><div class="feed" style="margin-top:12px">'+evs.slice(0,12).map(R5.evHTML).join('')+'</div></details>';
 return h+R5.rodape()};
R5.rodape=()=>'<p class="sm r5rod"><i class=ri-help></i> Dúvidas? <a href="#ajuda">Veja a ajuda</a> ou <a href="https://wa.me/'+R5.WA+'?text='+encodeURIComponent('Olá! Preciso de ajuda com o Radar.')+'" target="_blank" rel="noopener">fale com a gente no WhatsApp</a>.</p>';

/* ======================================================================
   CONCORRENTE: números explicados, última olhada, gráficos com leitura
   ====================================================================== */
clock=function(c){return '<div class="timer"><span class="dot"></span><span><b>'+ultimaOlhada(c)+'</b><span class="sm" style="display:block">O Radar olha de novo sozinho, '+R5.freq(typeof PLANO!=='undefined'&&PLANO?PLANO.intervalo_horas:24)+'</span></span></div>'};

R5.explicaConc=function(c){const g=IG(c),s=SITE(c),eu=minhaIG(),n=R5.n1,L=[];
 if(g){L.push(eu&&eu.seguidores?(g.seguidores>eu.seguidores?'Ela tem <b>'+fmt(g.seguidores)+'</b> seguidores, '+n(g.seguidores/eu.seguidores)+' vezes o seu público ('+fmt(eu.seguidores)+').':'Ela tem <b>'+fmt(g.seguidores)+'</b> seguidores, menos que você ('+fmt(eu.seguidores)+').'):'Ela tem <b>'+fmt(g.seguidores)+'</b> seguidores: é o tamanho do público dela no Instagram.');
  L.push('Publica <b>'+n(g.posts_semana)+'</b> posts por semana'+(eu?' (você: '+n(eu.posts_semana)+')':'')+'.'+(g.ultimo_post_dias>=7?' Está há '+g.ultimo_post_dias+' dias sem postar: boa hora para você aparecer.':''));
  L.push('Engajamento de <b>'+pct(g.engajamento)+'</b>: de cada 100 seguidores dela, cerca de '+n(g.engajamento)+' curtem ou comentam cada post'+(eu?' (nos seus: '+n(eu.engajamento)+')':'')+'.'+(g.curtidas_ocultas?' Ela esconde as curtidas, então o número real é maior.':''))}
 if(s&&s.faixa_precos)L.push('Preço típico de <b>'+reais(s.faixa_precos.mediana)+'</b>: metade dos produtos do site dela custa menos que isso.');
 return L.length?'<div class="card r5num"><b class="r5num-t"><i class=ri-info></i> O que esses números dizem</b><ul>'+L.map(x=>'<li>'+x+'</li>').join('')+'</ul></div>':''};
R5.o.renderConcCloud=renderConcCloud;
renderConcCloud=function(c){let h=R5.o.renderConcCloud(c);const x=R5.explicaConc(c);if(x)h=h.replace('<div class="tabs" role="tablist">',x+'<div class="tabs" role="tablist">');return h};

R5.o.cmpRow=cmpRow;
cmpRow=function(l,a,b,f){const h=R5.o.cmpRow(l,a,b,f);let fr='';const n=R5.n1;
 if(l==='Seguidores')fr=a>=b?'Seu público é maior que o dela.':a>0?'Ela tem '+n(b/a)+' vezes o seu público.':'';
 else if(l==='Posts por semana')fr=a>=b?'Você posta tanto quanto ela, ou mais.':a>0?'Ela posta '+n(b/a)+' vezes mais que você.':'Ela está postando e você não postou nos últimos dias.';
 else if(l==='Engajamento médio')fr=a>=b?'Suas clientes reagem mais aos seus posts do que as dela.':'As clientes dela reagem mais aos posts dela do que as suas.';
 return fr?h.replace(/<\/div>$/,'<p class="sm r5cmp">'+fr+'</p></div>'):h};

graficoBloco=function(titulo,pts,fmtv,cor,tipo){if(pts.length<2)return '<div class="card"><b>'+esc(titulo)+'</b><p class="sm" style="margin-top:6px">O gráfico aparece depois de alguns dias de leituras: o Radar guarda um ponto por dia.</p></div>';
 const a=pts[0].v,b=pts[pts.length-1].v,d=b-a,dias=Math.max(1,Math.round((pts[pts.length-1].t-pts[0].t)/864e5)),p=a?d/a*100:0,dd=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
 const parado=tipo==='eng'?Math.abs(d)<0.1:Math.abs(p)<1;let fr='';
 if(tipo==='seg')fr=parado?'O número de seguidores dela ficou praticamente igual em '+dias+' dias.':d>0?'Ela ganhou <b>'+fmt(d)+'</b> seguidores em '+dias+' dias (+'+R5.n1(p)+'%). Crescimento rápido costuma vir de um post que bombou ou de anúncio: veja os posts dela desse período.':'Ela perdeu <b>'+fmt(-d)+'</b> seguidores em '+dias+' dias.';
 else if(tipo==='eng')fr=parado?'O engajamento dela ficou estável: as clientes reagem aos posts dela do mesmo jeito.':d>0?'O engajamento dela subiu de '+pct(a)+' para '+pct(b)+': os posts dela estão chamando mais atenção. Vale ver o que ela mudou.':'O engajamento dela caiu de '+pct(a)+' para '+pct(b)+': os posts dela estão chamando menos atenção. Boa hora para você se destacar.';
 else if(tipo==='meus')fr=parado?'Seus seguidores ficaram estáveis em '+dias+' dias.':d>0?'Você ganhou <b>'+fmt(d)+'</b> seguidores em '+dias+' dias. Continue nesse ritmo!':'Você perdeu '+fmt(-d)+' seguidores em '+dias+' dias. Postar com constância ajuda a recuperar.';
 return '<div class="card" style="display:grid;gap:8px"><div class="row" style="flex-wrap:wrap;gap:4px 10px"><b class="fl" style="min-width:160px">'+esc(titulo)+'</b><span class="sm">hoje: <b style="color:var(--ink)">'+fmtv(b)+'</b> <b style="color:'+(d>=0?'#16a34a':'#dc2626')+'">'+(d>=0?'+':'')+(tipo==='eng'?R5.n1(d)+' ponto'+(Math.abs(d)>=2?'s':''):fmtv(d))+'</b> em '+dias+' dias</span></div>'+linha(pts,640,90,cor)+
 '<div class="r5eixo"><span>'+dd(pts[0].t)+'</span><span>'+dd(pts[pts.length-1].t)+'</span></div>'+(fr?explica(fr):'')+'</div>'};
blocoEvolucao=function(c){const box='evo_'+c.id;histConc(c.id).then(H=>{const el=$(box);if(!el)return;const S=k=>H.filter(x=>typeof x[k]==='number').map(x=>({t:Date.parse(x.feita_em),v:x[k]}));
  el.innerHTML='<div class="two">'+graficoBloco('Seguidores de '+c.nome,S('seg'),x=>fmt(Math.round(x)),'#D62976','seg')+graficoBloco('Engajamento de '+c.nome,S('eng'),x=>pct(x),'#9B3FD0','eng')+'</div>'+(S('meus').length>1?graficoBloco('Seus seguidores',S('meus'),x=>fmt(Math.round(x)),'#7B3FC4','meus'):'');afterRender()});
 return '<div id="'+box+'">'+carregando('Carregando evolução…')+'</div>'};
formatosBloco=function(g){const F=((g&&g.ritmo&&g.ritmo.formatos)||[]).filter(x=>x.posts).slice().sort((a,b)=>b.media-a.media);if(!F.length)return '';const t=F[0],s=F[1];
 return '<div class="card" style="display:grid;gap:10px"><b>Formatos que mais engajam</b>'+barras(F,x=>x.formato+' · '+x.posts+' posts',x=>Math.round(x.media),'#7B3FC4')+
 explica('O formato que mais dá resultado para ela é <b>'+esc(t.formato)+'</b>: média de '+fmt(Math.round(t.media))+' curtidas e comentários por post'+(s?', contra '+fmt(Math.round(s.media))+' em '+esc(s.formato):'')+'. Se você ainda não usa esse formato, vale testar.')+'</div>'};

linha=function(pts,w,h,cor){if(!pts.length)return '';cor=cor||'#D62976';const xs=pts.map(p=>p.t),ys=pts.map(p=>p.v),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const X=t=>(x1===x0?0.5:(t-x0)/(x1-x0))*w,Y=v=>h-6-(y1===y0?0.5:(v-y0)/(y1-y0))*(h-14),P=pts.map(p=>X(p.t).toFixed(1)+','+Y(p.v).toFixed(1)),u=pts[pts.length-1],id='lg'+Math.random().toString(36).slice(2,7);
 return '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" width="100%" height="'+h+'" role="img" aria-label="Gráfico de evolução" style="display:block;overflow:visible"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+cor+'" stop-opacity=".16"/><stop offset="1" stop-color="'+cor+'" stop-opacity="0"/></linearGradient></defs><polygon points="0,'+h+' '+P.join(' ')+' '+w+','+h+'" fill="url(#'+id+')"/><polyline fill="none" stroke="'+cor+'" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" points="'+P.join(' ')+'"/><line x1="'+X(u.t)+'" y1="'+Y(u.v)+'" x2="'+(X(u.t)-0.01)+'" y2="'+Y(u.v)+'" stroke="'+cor+'" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>'};
/* mapa de calor com leitura prática */
mapaCalor=function(posts,titulo){const D=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],F=['0–3h','3–6h','6–9h','9–12h','12–15h','15–18h','18–21h','21–24h'];const g=D.map(()=>F.map(()=>({n:0,s:0})));
 (posts||[]).forEach(p=>{const t=Date.parse(p.data);if(!t)return;const br=new Date(t-3*36e5);const c=g[br.getUTCDay()][Math.floor(br.getUTCHours()/3)];c.n++;c.s+=(p.vezes_media||1)});
 const mx=Math.max(0.01,...g.flat().map(c=>c.n?c.s/c.n:0));const top=[];g.forEach((l,i)=>l.forEach((c,j)=>{if(c.n>=2){const v=c.s/c.n;if(v>=1.1)top.push({v,i,j})}}));top.sort((a,b)=>b.v-a.v);
 const lista=top.slice(0,3).map(x=>'<b>'+R5.DIAS[x.i]+' '+R5.FAIXAS[x.j]+'</b> ('+R5.n1(x.v)+'x o normal)');
 return '<div class="card" style="display:grid;gap:10px"><b>'+esc(titulo)+'</b><div class="heat" role="table" aria-label="Mapa de calor de engajamento por dia e horário">'+'<span></span>'+F.map(f=>'<span class="hh">'+f+'</span>').join('')+
 g.map((l,i)=>'<span class="hd">'+D[i]+'</span>'+l.map(c=>{const v=c.n?c.s/c.n:0;return '<span class="hc" style="background:'+(c.n?'rgba(214,41,118,'+(0.12+0.88*v/mx).toFixed(2)+')':'var(--soft,#f4f4f7)')+'" title="'+c.n+' posts · '+(c.n?R5.n1(v)+'x o engajamento normal':'sem posts')+'">'+(c.n?c.n:'')+'</span>'}).join('')).join('')+'</div>'+
 '<div class="r5leg"><span><i style="background:rgba(214,41,118,.2)"></i>menos interação</span><span><i style="background:rgba(214,41,118,1)"></i>mais interação</span></div>'+
 explica('cada quadrado é um dia e um horário. Quanto mais forte a cor, mais as clientes curtiram e comentaram os posts publicados ali, comparado com o normal de cada loja. O número é quantos posts saíram naquele horário.'+(lista.length?' <b>Na prática:</b> publique seus posts mais importantes em '+(lista.length>1?lista.slice(0,-1).join(', ')+' ou '+lista[lista.length-1]:lista[0])+'.':' Ainda não há posts suficientes para apontar o melhor horário.'),'Como ler:')+'</div>'};

/* ======================================================================
   MEU INSTAGRAM e ÍNDICE DO NICHO (números + o que significam)
   ====================================================================== */
blocoIndice=function(){const seg=conta.emp.seg||'seu ramo',n=R5.n1;
 if(!temR('indice'))return '<!--indice--><div class="card" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div class="fl" style="min-width:min(100%,14em)"><b>Índice do nicho</b><p class="sm">Veja se o seu engajamento, seus posts por semana e seus seguidores estão acima ou abaixo da loja típica de '+esc(seg)+', com a explicação de cada número.</p></div><a class="btn sec sm" href="#planos">Liberar no plano '+esc(planoCom('indice'))+'</a></div>';
 const I=pl.indice;
 let h='<!--indice--><div class="card indice"><div class="row" style="flex-wrap:wrap;gap:8px"><div class="fl" style="min-width:200px"><b style="font-size:18px">Índice do nicho · '+esc(seg)+'</b><span class="sm" style="display:block">'+(I&&!I.erro?'Você comparada com '+I.perfis+' loja'+(I.perfis>1?'s':'')+' do seu ramo que o Radar acompanha.':'Compare o seu Instagram com as lojas do seu ramo.')+'</span></div><button class="btn sec sm" data-neg="indice" '+(ocupado.indice?'disabled':'')+'>'+ic('refresh',14)+(ocupado.indice?'Calculando…':I?'Atualizar':'Calcular')+'</button></div>';
 if(I&&I.erro)return h+'<div class="note">'+esc(I.erro)+'</div></div>';
 if(!I)return h+'<p class="sm">Toque em Calcular para ver se você está acima ou abaixo da loja típica do seu ramo, com a explicação de cada número.</p></div>';
 if(!I.suficiente)h+='<p class="ill">Ainda há poucas lojas de '+esc(seg)+' no Radar ('+I.perfis+'). Os números ficam mais precisos com o tempo.</p>';
 const M=I.meu||null;let bons=0,tot=0;
 const fr=(k,meu,med,v)=>{const vv=v&&v[0];
  if(k==='eng')return (meu!=null?'De cada 100 seguidores seus, cerca de <b>'+n(meu)+'</b> curtem ou comentam cada post. Na loja típica do ramo, '+n(med)+'.':'Na loja típica do ramo, de cada 100 seguidores, cerca de '+n(med)+' curtem ou comentam cada post.')+
   (vv==='acima'?' Suas clientes reagem mais que a média: o que você posta está funcionando.':vv==='media'?' Você está no nível do seu ramo.':vv==='pouco'?' Suas clientes reagem um pouco menos. Teste mais Reels e perguntas na legenda.':vv==='abaixo'?' Suas clientes reagem bem menos que no seu ramo. Veja acima quais formatos e horários funcionam melhor para você.':'');
  if(k==='posts')return (meu!=null?'Você publica <b>'+n(meu)+'</b> posts por semana; a loja típica do ramo publica '+n(med)+'.':'A loja típica do ramo publica '+n(med)+' posts por semana.')+
   (vv==='acima'?' Você aparece mais que a média no feed das clientes.':vv==='media'?' Seu ritmo está igual ao do ramo.':vv?' Postar com mais frequência faz o Instagram mostrar sua loja para mais gente. O Calendário da semana ajuda a planejar.':'');
  return (meu!=null?'Você tem <b>'+fmt(meu)+'</b> seguidores; a loja típica do ramo tem '+fmt(med)+'.':'A loja típica do ramo tem '+fmt(med)+' seguidores.')+
   (vv==='acima'?' Seu público já é maior que o da maioria das lojas do ramo.':vv==='media'?' Seu público tem o tamanho típico do ramo.':vv?' Crescer leva tempo: constância nos posts e respostas rápidas aos comentários ajudam.':'')};
 h+=[['eng','Engajamento',M&&M.engajamento,I.engajamento,x=>pct(x)],['posts','Posts por semana',M&&M.posts_semana,I.posts_semana,n],['seg','Seguidores',M&&M.seguidores,I.seguidores,x=>fmt(Math.round(x))]].map(([k,rot,meu,med,f])=>{
  if(med==null)return '';const tem=meu!=null,r=tem&&med>0?meu/med:null;
  const v=r==null?null:r>=1.1?['acima','verde','Acima do ramo']:r>=0.9?['media','azul','Na média']:r>=0.6?['pouco','amarelo','Um pouco abaixo']:['abaixo','vermelho','Abaixo do ramo'];
  if(v){tot++;if(r>=0.9)bons++}const mx=Math.max(meu||0,med,0.0001),dif=r==null?'':(r>=1?'+':'')+Math.round((r-1)*100)+'%';
  return '<div class="ixl"><div class="row" style="gap:8px;flex-wrap:wrap"><b class="fl">'+rot+'</b>'+(v?'<span class="sf-tag '+v[1]+'">'+v[2]+'</span>':'')+'</div>'+
  '<div class="ixn"><span><b>'+(tem?f(meu):'—')+'</b><small>você</small></span><span><b>'+f(med)+'</b><small>loja típica do ramo</small></span>'+(dif?'<span><b class="'+(r>=1?'pos':'neg')+'">'+dif+'</b><small>diferença</small></span>':'')+'</div>'+
  (tem?'<div class="sf-c"><span class="sf-k">Você</span><div class="bar"><i data-w="'+Math.round(meu/mx*100)+'" style="background:var(--ig2)"></i></div><b>'+f(meu)+'</b></div><div class="sf-c"><span class="sf-k">Ramo</span><div class="bar"><i data-w="'+Math.round(med/mx*100)+'" style="background:#B9B2C4"></i></div><b>'+f(med)+'</b></div>':'')+
  explica(fr(k,meu,med,v),'O que significa:')+'</div>'}).join('');
 const Fm=I.formatos||{},tt=Object.values(Fm).reduce((a,b)=>a+(+b||0),0);
 if(tt>0){const lf=Object.entries(Fm).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4);const p0=Math.round(lf[0][1]/tt*100);
  h+='<div class="ixl"><b>Formatos que o seu ramo mais usa</b>'+lf.map(([nm,q])=>{const p=Math.round(q/tt*100);return '<div><div class="row"><span class="sm fl" style="color:var(--ink)">'+esc(nm)+'</span><b class="sm">'+p+'% dos posts</b></div><div class="bar"><i data-w="'+p+'" style="background:#7B3FC4"></i></div></div>'}).join('')+
  explica('é o tipo de post que as lojas de '+esc(seg)+' mais publicam. <b>'+esc(lf[0][0])+'</b> aparece em '+p0+'% dos posts. Se você quase não usa esse formato, vale testar.','O que significa:')+'</div>'}
 if(tot)h+='<p class="ixr"><b>Resumo:</b> você está na média ou acima em <b>'+bons+' de '+tot+'</b> ponto'+(tot>1?'s':'')+'.'+(bons===tot?' Ótimo trabalho!':bons===0?' Comece pelo ponto mais abaixo.':' Foque no que está em amarelo ou vermelho.')+'</p>';
 if(!M)h+='<div class="note">Para comparar, o Radar precisa ler o Instagram da sua loja ('+esc(conta.loja.ig||'')+'). Ele tem que ser conta Comercial ou de Criador de conteúdo.</div>';
 h+='<p class="sm">Loja típica = a do meio da lista: metade das lojas do ramo fica acima e metade abaixo. Assim, uma loja gigante não distorce a conta.'+(I.gerado_em?' Atualizado em '+new Date(I.gerado_em).toLocaleDateString('pt-BR')+'.':'')+'</p>';
 return h+'</div>'};

R5.o.renderPerfil=renderPerfil;
renderPerfil=function(){let h=R5.o.renderPerfil();const P=pl.perfil;if(!P||P.erro||!P.meu||ocupado.perfil)return h;const m=P.meu,R=m.ritmo||{dias:[],faixas:[],formatos:[]},n=R5.n1,I=pl.indice;
 let t='Engajamento de <b>'+pct(m.engajamento||0)+'</b>: de cada 100 seguidores seus, cerca de '+n(m.engajamento)+' curtem ou comentam cada post'+(I&&!I.erro&&I.engajamento!=null?' (na loja típica do seu ramo, '+n(I.engajamento)+')':'')+'.';
 t+=' Você publica <b>'+n(m.posts_semana)+'</b> posts por semana'+(P.frequencia_ideal?'; a IA sugere '+esc(P.frequencia_ideal):'')+'.';
 if(m.ultimo_post_dias>=4)t+=' Faz <b>'+m.ultimo_post_dias+' dias</b> que você não posta: quem posta com constância costuma aparecer mais para as clientes.';
 if(P.nota!=null)t+=' A nota <b>'+esc(String(P.nota))+'</b> é a avaliação da IA de 0 a 10 (abaixo de 5: precisa de atenção · de 5 a 7: no caminho · 8 ou mais: muito bom).';
 const a1='<span class="sm">desde o último post</span></div></div>';h=h.replace(a1,a1+explica(t));
 const ds=(R.dias||[]).filter(d=>d.posts);let td='Poste em dias diferentes durante algumas semanas para o Radar descobrir o seu melhor dia.';
 if(ds.length>=2){const b=ds.slice().sort((x,y)=>y.media-x.media)[0],tp=ds.reduce((s,d)=>s+d.posts,0),av=ds.reduce((s,d)=>s+d.media*d.posts,0)/Math.max(1,tp),pp=av?(b.media/av-1)*100:0;
  td='Seu melhor dia é <b>'+esc(b.dia)+'</b>: os posts publicados nele têm em média '+fmt(Math.round(b.media))+' curtidas e comentários, '+(pp>=5?Math.round(pp)+'% acima da sua média.':'perto da sua média.')+' Guarde esse dia para o post mais importante da semana.'}
 const a2='</div><div class="card" style="display:grid;gap:12px"><b>Horários e formatos</b>';h=h.replace(a2,explica(td)+a2);
 const fx=(R.faixas||[]).filter(d=>d.posts).sort((x,y)=>y.media-x.media),fm=(R.formatos||[]).filter(d=>d.posts).sort((x,y)=>y.media-x.media);let th='';
 if(fx.length)th+='Seu melhor horário é <b>'+esc(fx[0].faixa)+'</b> ('+fmt(Math.round(fx[0].media))+' curtidas e comentários por post). ';
 if(fm.length)th+='Seu formato mais forte é <b>'+esc(fm[0].formato)+'</b>'+(fm[1]?': '+fmt(Math.round(fm[0].media))+' por post, contra '+fmt(Math.round(fm[1].media))+' em '+esc(fm[1].formato):'')+'.';
 h=h.replace('</div></div><!--indice-->',explica(th||'Os horários e formatos aparecem depois que o Radar ler mais posts seus.')+'</div></div><!--indice-->');
 return h};

/* calendário: dias fortes do nicho explicados */
R5.o.renderPlanejar=renderPlanejar;
renderPlanejar=function(){let h=R5.o.renderPlanejar();const C=pl.calendario;
 if(plTab==='calendario'&&C&&C.nicho&&C.nicho.length&&!ocupado.calendario){const top=C.nicho.filter(x=>x.posts).sort((a,b)=>b.media-a.media).slice(0,2).map(x=>'<b>'+esc(String(x.dia).toLowerCase())+'</b>');
  const a='</div><p class="ill" style="margin-top:8px">Gerado em ';if(top.length)h=h.replace(a,explica('cada barra é a média de curtidas e comentários dos posts das concorrentes naquele dia. Os dias mais fortes no seu ramo são '+top.join(' e ')+': use esses dias para os posts mais importantes.','Como ler:')+a)}
 return h};

/* avaliações do Google explicadas */
R5.o.renderAvaliacoes=renderAvaliacoes;
renderAvaliacoes=function(){let h=R5.o.renderAvaliacoes();const G=pl.google;if(!G||G.erro||ocupado.google||!temR('avaliacoes'))return h;const n=R5.n1;
 const cs=(G.conc||[]).filter(c=>c.ok&&c.nota!=null),mn=R5.media(cs.map(c=>c.nota)),ma=R5.media(cs.map(c=>c.avaliacoes||0)),eu=G.eu;let t='';
 if(eu&&eu.ok&&eu.nota!=null&&mn!=null){t='Sua nota é <b>'+n(eu.nota)+'</b> com '+fmt(eu.avaliacoes||0)+' avaliações; a média das concorrentes é <b>'+n(mn)+'</b>'+(ma!=null?' com '+fmt(Math.round(ma))+' avaliações':'')+'.';
  t+=eu.nota>=mn+0.1?' Quem pesquisa no Google vê sua loja mais bem avaliada.':eu.nota>=mn-0.1?' Vocês estão empatadas: avaliações novas podem fazer a diferença.':' Elas estão mais bem avaliadas. Peça avaliação às clientes satisfeitas e responda as críticas com calma.';
  if(ma!=null&&(eu.avaliacoes||0)<ma)t+=' Ter mais avaliações também passa confiança para quem ainda não conhece a loja.'}
 else if(mn!=null)t='A nota média das concorrentes no Google é <b>'+n(mn)+'</b>. Se a sua loja não apareceu, confira se ela tem Perfil da Empresa no Google com o mesmo nome e cidade do cadastro.';
 return t?h.replace('</tbody></table>','</tbody></table><div style="margin:12px 0 8px">'+explica(t)+'</div>'):h};

/* relatório: como ler a tabela */
R5.o.renderRelatorio=renderRelatorio;
renderRelatorio=function(){const h=R5.o.renderRelatorio();return h.replace('</tbody></table></div>','</tbody></table></div><p class="sm">Como ler: <b>Variação</b> é quantos seguidores a concorrente ganhou ou perdeu no período. <b>Engajamento</b> é, de cada 100 seguidores, quantos curtem ou comentam cada post. <b>Preço típico</b> é o preço do meio da vitrine: metade dos produtos custa menos que isso.</p>')};

/* lista de concorrentes: legenda dos números e sugestões */
R5.o.renderLista=renderLista;
renderLista=function(){let h=R5.o.renderLista();
 const i=h.indexOf('<button class="btn pri" data-act="add">');if(i>=0){const fim='Adicionar concorrente</button></div>',j=h.indexOf(fim,i);if(j>0)h=h.slice(0,i)+'<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sec" data-r5="sugerir">'+ic('target')+'Sugestões</button>'+h.slice(i,j)+'Adicionar concorrente</button></div></div>'+h.slice(j+fim.length)}
 return h.replace('<div class="cgrid">','<p class="sm r5leg2"><b>Engajamento</b> = de cada 100 seguidores, quantos curtem ou comentam cada post. <b>Posts/sem.</b> = média de posts por semana.</p><div class="cgrid">')};

/* ======================================================================
   CRIAR COM IA: menos tipos, marca automática
   ====================================================================== */
TIPOS_CRIAR.splice(0,TIPOS_CRIAR.length,['post','<i class=ri-star></i> Post'],['carrossel','<i class=ri-image></i> Carrossel'],['roteiro','<i class=ri-film></i> Reels'],['stories','<i class=ri-phone></i> Stories'],['anuncio','<i class=ri-mega></i> Anúncio'],['whatsapp','<i class=ri-whats></i> WhatsApp']);
R5.o.renderCriar=renderCriar;
renderCriar=function(){if(!TIPOS_CRIAR.some(t=>t[0]===tipoCriar))tipoCriar='post';return R5.o.renderCriar()};
avisoMarca=function(){return ''};
R5.o.blocoVoz=blocoVoz;
blocoVoz=function(){const V=lojaAtual().voz;return '<div class="note r5voz"><i class=ri-voice></i><span class="fl">'+(V&&V.resumo?'A IA escreve no jeito da sua marca'+(V.tom?': '+esc(V.tom):'')+'.':R5.marcaRodando?'O Radar está aprendendo o jeito da sua marca…':'A IA aprende o jeito da sua marca lendo o seu Instagram.')+'</span><a class="lnk" href="#loja">Ajustar</a></div>'};
R5.o.blocoMarcaRadar=blocoMarcaRadar;
blocoMarcaRadar=function(){const h=R5.o.blocoMarcaRadar();return h?h+R5.o.blocoVoz():h};
R5.o.gerarAgora=gerarAgora;
gerarAgora=function(){const r=R5.o.gerarAgora.apply(this,arguments);Promise.resolve(r).then(()=>{try{if(gerado&&!gerado.erro)R5.flag('criou',1)}catch(e){}}).catch(()=>{});return r};
R5.marcaAuto=async function(){try{if(window.RADAR_DEMO||!CLOUD||!sess||!temR('gerador'))return;const E=lojaAtual();if(!E||!E.id||E.marca)return;if(!(PLANO.ia_mes>=60||emTeste()))return;
 const k='marca_'+E.id;if(Date.now()-(+R5.get(k)||0)<20*3600e3)return;R5.set(k,Date.now());R5.marcaRodando=1;const r=await acao('marca');R5.marcaRodando=0;
 if(r&&!r.erro){USO_IA++;const v=r.voz;delete r.voz;const E2=LOJAS.find(x=>x.id===E.id);if(E2){E2.marca=r;if(v&&!(E2.voz&&E2.voz.resumo))E2.voz=v}LOGO_IMG=null}}catch(e){R5.marcaRodando=0}};

/* ======================================================================
   CONTA: resumo do dia, marca, ajuda
   ====================================================================== */
R5.blocoResumo=function(){if(!CLOUD||!PERFIL)return '';const P=PERFIL,cn=P.resumo_canal||'email',diario=temR('resumo_diario');
 return '<div class="card r5res" style="display:grid;gap:10px;margin-bottom:14px"><b>'+(diario?'Resumo do dia':'Resumo da semana')+'</b><p class="sm">'+(diario?'Todo dia às 8h, um resumo curto: o que as concorrentes fizeram, o que fazer hoje e o melhor horário para postar.':'Toda segunda às 8h, um resumo da semana das suas concorrentes. No plano '+esc(planoCom('resumo_diario'))+', ele chega todo dia e também pelo WhatsApp.')+'</p>'+
 '<div class="r5canal" role="radiogroup" aria-label="Como receber o resumo">'+[['whatsapp','WhatsApp'],['email','E-mail'],['off','Não quero']].map(x=>'<label class="r5op'+(x[0]==='whatsapp'&&!diario?' off':'')+'"><input type="radio" name="r5canal" value="'+x[0]+'"'+(cn===x[0]?' checked':'')+(x[0]==='whatsapp'&&!diario?' disabled':'')+'><span>'+x[1]+'</span></label>').join('')+'</div>'+
 '<div id="r5wa"'+(cn==='whatsapp'?'':' hidden')+'><label class="f" for="r5num"><span>Seu WhatsApp com DDD</span><input id="r5num" type="tel" inputmode="tel" autocomplete="tel" value="'+esc(P.whatsapp||'')+'" placeholder="(11) 91234-5678"></label></div>'+
 '<button class="btn pri sm" style="justify-self:start" data-r5="salvaresumo">Salvar</button></div>'};
R5.o.blocoWhats=blocoWhats;
blocoWhats=function(){return R5.blocoResumo()+R5.o.blocoWhats()};
R5.o.renderLoja=renderLoja;
renderLoja=function(){const h=R5.o.renderLoja();const aj='<a class="card r5aj" href="#ajuda"><span class="h3i" style="background:#F1E7FB;color:#7B3FC4"><i class=ri-help></i></span><span class="fl"><b>Ajuda e dúvidas</b><span class="sm" style="display:block">Como o Radar funciona, o que cada número quer dizer e como falar com a gente.</span></span>'+ic('arrow',20)+'</a>';
 const a='<p class="ill">Seus dados ficam salvos';return h.indexOf(a)>=0?h.replace(a,aj+a):h+aj};

R5.renderAjuda=function(){const F=[
 ['Como o Radar sabe o que as concorrentes fazem?','Ele lê o Instagram público delas pela API oficial da Meta e, quando elas têm, o site. Não precisa de senha de ninguém, e elas não ficam sabendo.'],
 ['De quanto em quanto tempo ele olha?','No seu plano, '+R5.freq(PLANO.intervalo_horas)+'. Você também pode tocar em “Verificar agora” na página de cada concorrente.'],
 ['Por que uma concorrente não aparece direito?','O Instagram dela precisa ser conta Comercial ou de Criador de conteúdo. Perfis pessoais ou privados não podem ser lidos pela API oficial. Alguns sites também bloqueiam leitura automática; aí o Radar usa só o Instagram.'],
 ['O que é engajamento?','É a conta de quantas pessoas reagem aos posts. Um engajamento de 2% quer dizer que, de cada 100 seguidores, cerca de 2 curtem ou comentam cada post. Quanto maior, mais as clientes prestam atenção no que a loja publica.'],
 ['O que é a “loja típica do ramo” no índice do nicho?','É a loja do meio da lista: metade das lojas do seu ramo fica acima e metade abaixo. Usamos essa conta para que uma loja gigante não distorça a comparação.'],
 ['O que quer dizer “3x o engajamento normal”?','Que aquele post teve três vezes mais curtidas e comentários do que os posts normais da mesma loja. É o sinal de que o assunto ou o formato funcionou.'],
 ['Como funciona o teste grátis?','Toda conta nova ganha 7 dias do plano Pro, uma vez por CPF, sem cartão. Depois, a conta volta para o Grátis e nada é apagado: as concorrentes acima do limite ficam pausadas até você ter vaga.'],
 ['Como cancelo a assinatura?','Em Minha conta, toque em Ver planos e pagamento e depois em Cancelar assinatura. Não tem multa: você usa até o fim do mês pago.'],
 ['Meus dados estão seguros?','Sim. Seguimos a LGPD, guardamos só o necessário para o Radar funcionar e você pode apagar a conta quando quiser. Veja os <a href="termos.html" target="_blank" rel="noopener">Termos e a Política de Privacidade</a>.']];
 return '<div class="ph"><div><span class="lbl">Ajuda</span><h1>Dúvidas frequentes</h1></div></div><div class="card r5faq">'+F.map((x,i)=>'<details'+(i?'':' open')+'><summary>'+esc(x[0])+'</summary><p>'+x[1]+'</p></details>').join('')+'</div>'+
 '<div class="card r5ctt"><span class="h3i" style="background:#E8F7EE;color:#15803d"><i class=ri-whats></i></span><div class="fl" style="min-width:min(100%,14em)"><b>Não achou a resposta?</b><span class="sm" style="display:block">Fale com a gente no WhatsApp. Respondemos em dias úteis.</span></div><a class="btn pri" href="https://wa.me/'+R5.WA+'?text='+encodeURIComponent('Olá! Preciso de ajuda com o Radar.')+'" target="_blank" rel="noopener">Chamar no WhatsApp</a></div>'};

/* ======================================================================
   SUGESTÕES DE CONCORRENTES
   ====================================================================== */
R5.listaSug=function(r){const L=(r.sugestoes||[]).filter(s=>s&&s.instagram&&!conc.some(c=>c.ig.toLowerCase()===String(s.instagram).toLowerCase()));R5.sugL=L;
 if(!L.length)return '<div class="note">Não encontramos sugestões agora para '+esc(r.nicho||conta.emp.seg||'o seu ramo')+(r.cidade?' em '+esc(r.cidade):'')+'. Você pode adicionar pelo @ do Instagram.</div><button class="btn pri" data-act="add">'+ic('plus')+'Adicionar pelo @</button>';
 return '<p class="sm">Lojas de '+esc(r.nicho||conta.emp.seg||'')+(r.cidade?' em '+esc(r.cidade):'')+' com Instagram ativo. A lista é automática: confira se a loja é mesmo sua concorrente antes de adicionar.</p><div class="r5sugs">'+
 L.map((s,i)=>'<div class="r5sug"><span class="r5sug-f">'+esc(String(s.nome||'?')[0])+(s.foto?'<img src="'+escI(s.foto)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span><div class="fl" style="min-width:0"><b>'+esc(s.nome||s.instagram)+'</b><span class="sm" style="display:block">'+esc(s.instagram)+(s.seguidores?' · '+fmt(s.seguidores)+' seguidores':'')+'</span>'+
  (s.nota?'<span class="sm" style="display:block"><i class=ri-star></i> '+R5.n1(s.nota)+' no Google'+(s.avaliacoes?' ('+fmt(s.avaliacoes)+' avaliações)':'')+'</span>':'')+(s.endereco?'<span class="sm r5clamp" style="display:block">'+esc(s.endereco)+'</span>':'')+'</div><button class="btn pri sm" data-r5add="'+i+'">Adicionar</button></div>').join('')+'</div>'};
R5.abrirSugestoes=async function(){if(CLOUD&&!podeAdd()){ofertaExtras();return}
 const topo='<div class="row"><h2 id="mT" class="fl" style="font-size:21px;font-weight:900">Sugestões de concorrentes</h2><button class="iconbtn btn sec sm" data-act="close" aria-label="Fechar">'+ic('x')+'</button></div>';
 const ok=R5.sug.emp===EMP_ID&&R5.sug.res&&Date.now()-R5.sug.t<30*60e3;
 openModal(topo+'<div id="r5sugl">'+(ok?R5.listaSug(R5.sug.res):carregando('Procurando lojas de '+(conta.emp.seg||'seu ramo')+' perto de você…'))+'</div>');if(ok)return;
 const r=await acao('sugerir');if(r&&!r.erro)R5.sug={emp:EMP_ID,t:Date.now(),res:r};const el=$('r5sugl');if(el)el.innerHTML=r&&r.erro?'<div class="note">'+esc(r.erro)+'</div><button class="btn sec" data-act="add" style="margin-top:10px">Adicionar pelo @</button>':R5.listaSug(r||{})};
R5.usarSug=function(i){const s=R5.sugL[+i];if(!s)return;if(CLOUD&&!podeAdd()){ofertaExtras();return}openModal(formConc());bindConc();
 $('cNome').value=String(s.nome||'').slice(0,80);$('cIg').value=s.instagram||'';$('cSite').value=s.site&&!/instagram\.com|facebook\.com|linktr\.ee/i.test(s.site)?s.site:'';$('cCid').value=s.cidade||'';
 const f=$('fConc');if(f){if(f.requestSubmit)f.requestSubmit();else{const b=f.querySelector('button[type=submit]');if(b)b.click()}}};

/* ======================================================================
   INSTALAR NO CELULAR (PWA)
   ====================================================================== */
R5.instalado=function(){try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||R5.flag('instalou')}catch(e){return R5.flag('instalou')}};
R5.instalar=function(){if(R5.bip){const e=R5.bip;R5.bip=null;e.prompt();(e.userChoice||Promise.resolve({})).then(c=>{if(c&&c.outcome==='accepted'){R5.flag('instalou',1);route()}});return}
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
 openModal('<h2 id="mT" style="font-size:21px;font-weight:900">Coloque o Radar na tela do celular</h2><p class="mut">Ele abre como um aplicativo, sem baixar nada da loja.</p>'+
 '<div class="acts">'+(ios?[['1','No Safari, toque no botão Compartilhar (o quadrado com a seta para cima).'],['2','Role e toque em “Adicionar à Tela de Início”.'],['3','Toque em Adicionar. Pronto!']]:[['1','No Chrome, toque nos três pontinhos no canto de cima.'],['2','Toque em “Instalar app” ou “Adicionar à tela inicial”.'],['3','Confirme. O ícone do Radar aparece junto com os seus apps.']]).map(x=>'<div class="act"><span class="n">'+x[0]+'</span><div>'+x[1]+'</div></div>').join('')+'</div>'+
 '<div class="row"><button class="btn sec fl" data-act="close">Depois</button><button class="btn pri fl" data-r5="instalei">Pronto, já coloquei</button></div>')};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();R5.bip=e});
addEventListener('appinstalled',()=>{R5.flag('instalou',1)});
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});

/* ======================================================================
   EVENTOS
   ====================================================================== */
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-r5],[data-r5add],[data-r5ctab]');if(!t)return;const d=t.dataset;
 if(d.r5ctab){cTab=d.r5ctab;return}
 e.preventDefault();
 if(d.r5add!==undefined){R5.usarSug(d.r5add);return}
 const a=d.r5;
 if(a==='sugerir'){R5.abrirSugestoes();return}
 if(a==='instalar'){R5.instalar();return}
 if(a==='instalei'){R5.flag('instalou',1);closeModal();route();toast('Pronto! Agora é só abrir o Radar pela tela do celular.');return}
 if(a==='ocultapassos'){R5.flag('passos_ok',1);route();return}
 if(a==='feed'){const x=$('todas');if(x){x.open=true;x.scrollIntoView({behavior:'smooth',block:'start'})}return}
 if(a==='salvaresumo'){const sel=document.querySelector('input[name=r5canal]:checked'),canal=sel?sel.value:'email',num=($('r5num')||{}).value||'';
  if(canal==='whatsapp'){const dg=num.replace(/\D/g,'');if(dg.length<10||dg.length>13){toast('Digite o WhatsApp com DDD.');return}}
  const upd={resumo_canal:canal};if(canal==='whatsapp')upd.whatsapp=num.trim();t.disabled=true;
  const q=await sb.from('perfis').update(upd).eq('id',PERFIL.id);t.disabled=false;if(q.error){toast(traduz(q.error.message));return}
  Object.assign(PERFIL,upd);toast(canal==='off'?'Resumo desligado.':'Pronto! O resumo vai chegar '+(canal==='whatsapp'?'no seu WhatsApp.':'no seu e-mail.'));route();return}
});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.name==='r5canal'){const w=$('r5wa');if(w)w.hidden=t.value!=='whatsapp'}});

/* ======================================================================
   ROTAS, CARGA E ACABAMENTO
   ====================================================================== */
R5.o.route=route;
route=function(){const h=(location.hash||'').slice(1);if(h==='ajuda'&&conta&&sess)return shell('loja',R5.renderAjuda());if(h==='todas'&&conta&&sess){history.replaceState(null,'','#painel');return R5.o.route()}return R5.o.route()};
R5.o.carregar=carregar;
carregar=async function(){const r=await R5.o.carregar.apply(this,arguments);if(r===true){R5.mes=null;setTimeout(R5.marcaAuto,4000)}return r};
R5.o.afterRender=afterRender;
afterRender=function(){R5.o.afterRender();try{
 if(CLOUD&&conta&&conta.loja&&!conta.loja.logo){const eu=minhaIG(),sp=document.querySelector('header .me .ring > span');if(eu&&eu.foto&&sp&&!sp.querySelector('img'))sp.insertAdjacentHTML('beforeend','<img class="r5av" src="'+escI(eu.foto)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">')}
 if(window.RADAR_DEMO&&!document.querySelector('.demo-bar')){const b=document.createElement('div');b.className='demo-bar';b.innerHTML='<span>Você está vendo uma <b>demonstração</b> com dados fictícios.</span><a href="app.html#cadastro">Criar minha conta grátis</a>';document.body.prepend(b)}
}catch(e){}};

/* textos do tutorial */
TOUR.painel=[['.ph h1','Sua tela de hoje','Aqui o Radar resume o dia: o que as concorrentes fizeram, o que você pode fazer e um botão para criar o post.'],['.hoje3','Três passos','O que mudou, o que fazer hoje e criar. Em um minuto você sabe o que importa.'],['.semaf','Você × concorrentes','Verde: você está bem. Amarelo: atenção. Vermelho: elas estão na frente. Cada linha explica o porquê.'],['.sino','Avisos','Quando uma concorrente lançar promoção ou um post dela bombar, o aviso aparece aqui.']];
if(TOUR.planejar&&TOUR.planejar[1])TOUR.planejar[1]=['.tabs','Três áreas','Criar com IA, Calendário da semana e Ideias: inspirações, datas do comércio e avaliações do Google.'];
if(TOUR.criar&&TOUR.criar[0])TOUR.criar[0]=['#fGerar .tipos','Escolha o que criar','Post, carrossel com artes, Reels, Stories, anúncio ou mensagem de WhatsApp.'];
if(TOUR.concorrente&&TOUR.concorrente[0])TOUR.concorrente[0]=['.hero','A concorrente','Os links e a última olhada do Radar. Ele volta a olhar sozinho.'];

/* liga o app só agora, com todas as telas novas no lugar */
window.RADAR_OK5=1;
window.RADAR_OK=window.RADAR_OK1&&window.RADAR_OK2&&window.RADAR_OK3&&window.RADAR_OK4?1:0;
if(typeof iniciarRadar==='function')iniciarRadar();

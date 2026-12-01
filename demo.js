/* ======================================================================
   Radar · modo demonstração (abra app.html?demo=1)
   Tudo aqui é fictício e fica só no navegador: nenhuma loja real,
   nenhum dado vai para o servidor. Sem ?demo=1 este arquivo não faz nada.
   ====================================================================== */
(function(){
if(!/[?&]demo=1(&|$)/.test(location.search))return;
window.RADAR_DEMO=1;
const H=36e5,D=864e5,AGORA=Date.now(),iso=t=>new Date(t).toISOString();
const UID='demo-usuario',EID='demo-loja';
const DIAS=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

/* mesmo cálculo de ritmo do robô */
function ritmo(posts){const dias=DIAS.map(d=>({dia:d,posts:0,inter:0})),fx={'Manhã (6h–12h)':{posts:0,inter:0},'Tarde (12h–18h)':{posts:0,inter:0},'Noite (18h–24h)':{posts:0,inter:0},'Madrugada (0h–6h)':{posts:0,inter:0}},fm={};
 posts.forEach(p=>{const br=new Date(Date.parse(p.data)-3*H),i=(p.curtidas||0)+(p.comentarios||0),d=dias[br.getUTCDay()];d.posts++;d.inter+=i;const h=br.getUTCHours();
  const f=h<6?'Madrugada (0h–6h)':h<12?'Manhã (6h–12h)':h<18?'Tarde (12h–18h)':'Noite (18h–24h)';fx[f].posts++;fx[f].inter+=i;fm[p.tipo]=fm[p.tipo]||{posts:0,inter:0};fm[p.tipo].posts++;fm[p.tipo].inter+=i});
 const med=o=>o.posts?Math.round(o.inter/o.posts):0;
 return {dias:dias.map(d=>({dia:d.dia,posts:d.posts,media:med(d)})),faixas:Object.entries(fx).map(([k,v])=>({faixa:k,posts:v.posts,media:med(v)})),formatos:Object.entries(fm).map(([k,v])=>({formato:k,posts:v.posts,media:med(v)})).sort((a,b)=>b.media-a.media)}}

const LEG=['Coleção de linho chegou! Peças leves para os dias quentes. Qual é a sua favorita?','Provador ao vivo: 3 looks com a mesma saia. Salve para lembrar!','Do P ao GG: todas as peças da vitrine em todos os tamanhos.','Fim de semana com 20% em toda a coleção de verão. Corre!','Look do dia: vestido midi + rasteira. Simples e lindo.','Bastidores da nova vitrine. Ficou do jeito que vocês pediram!',
 'Frete grátis para Campinas em compras acima de R$ 199.','As 5 peças mais vendidas da semana. Tem a sua aí?','Bolsas de palha chegaram em 3 cores.','Como usar o mesmo blazer de 4 jeitos diferentes.','Cliente feliz é tudo! Obrigada pelo carinho, Júlia.','Black Friday começa sexta: avise as amigas!'];
const HORAS=[19,12,20,9,18,13,21,10,19,17,20,11],PESO=h=>h>=18?1.35:h>=12?1.0:0.75;
function mkPosts(nome,seg,eng,porSem,imgs,quente,atraso){const avg=Math.max(5,Math.round(seg*eng/100)),out=[];const hoje0=new Date(AGORA-3*H);hoje0.setUTCHours(0,0,0,0);
 for(let i=0;i<12;i++){const dAtras=Math.round(i*7/porSem)+(atraso||0),hr=HORAS[(i+nome.length)%HORAS.length];let t=hoje0.getTime()-dAtras*D+hr*H+3*H+((i*17)%50)*6e4;if(t>AGORA-H)t-=D;
  const vm=(quente&&quente.i===i)?quente.v:[0.8,1.0,0.9,1.1,0.85,1.05,0.95,0.9,1.15,0.8,1.0,0.9][i]*PESO(hr);
  const inter=Math.round(avg*vm),com=Math.max(1,Math.round(inter*0.07));
  const hot=quente&&quente.i===i;out.push({link:'#',tipo:hot?'Reels':['Reels','Carrossel','Imagem'][(i+nome.length)%3],legenda:hot?LEG[1]:LEG[(i+nome.length)%LEG.length],curtidas:inter-com,comentarios:com,data:iso(t),vezes_media:0,foto:'demo/p'+(hot?2:imgs[i%imgs.length])+'.jpg',_q:hot?1:0})}
 out.sort((a,b)=>Date.parse(b.data)-Date.parse(a.data));const m=out.reduce((s,p)=>s+p.curtidas+p.comentarios,0)/out.length;out.forEach(p=>{p.vezes_media=p._q?quente.v:Math.round((p.curtidas+p.comentarios)/m*10)/10;delete p._q});return out}
function mkIG(usuario,nome,seg,eng,porSem,imgs,foto,bio,quente,atraso){const posts=mkPosts(usuario,seg,eng,porSem,imgs,quente,atraso);const inter=Math.round(posts.reduce((s,p)=>s+p.curtidas+p.comentarios,0)/posts.length);
 return {ok:true,usuario,nome,seguidores:seg,seguindo:410,posts_total:380,bio,foto,posts,interacoes_media:inter,posts_semana:porSem,engajamento:Math.round(inter/seg*1000)/10,ultimo_post_dias:Math.floor((AGORA-Date.parse(posts[0].data))/D),ritmo:ritmo(posts),curtidas_ocultas:false}}

const MINHA=mkIG('atelieaurora.exemplo','Ateliê Aurora',3840,2.1,2.5,[1,5,9,2,6,10],'demo/eu.png','Moda feminina leve e atemporal · Campinas · Enviamos para todo o Brasil',{i:0,v:2.4});
const CONC=[
 {id:'demo-c1',nome:'Bella Trama Moda',ig:'@bellatrama.exemplo',site:'bellatrama.exemplo',cidade:'Campinas, SP',
  igd:mkIG('bellatrama.exemplo','Bella Trama Moda',12400,3.4,5.2,[2,4,6,8,10,12],'demo/av1.png','Moda feminina do P ao GG · Loja física no Cambuí',{i:1,v:3.1}),
  site:{ok:true,url:'#',titulo:'Bella Trama Moda',fonte:'api_da_loja',em_promocao:6,faixa_precos:{min:59.9,mediana:139.9,max:389},promocoes:['Semana do linho: 20% em toda a coleção','Frete grátis acima de R$ 249'],titulos:['Linho','Vestidos','Plus size','Acessórios'],
   produtos:[{nome:'Vestido midi de linho',preco:189.9,de:239.9,desconto:21,foto:'demo/pr1.jpg',link:'#'},{nome:'Blusa de algodão com botões',preco:89.9,foto:'demo/pr2.jpg',link:'#'},{nome:'Saia evasê',preco:119.9,de:149.9,desconto:20,foto:'demo/pr3.jpg',link:'#'},{nome:'Bolsa de palha média',preco:149.9,foto:'demo/pr4.jpg',link:'#'},{nome:'Vestido longo estampado',preco:229.9,foto:'demo/pr5.jpg',link:'#'},{nome:'Camisa de linho',preco:139.9,de:174.9,desconto:20,foto:'demo/pr6.jpg',link:'#'}]},
  ia:{resumo:'A Bella Trama está postando quase todo dia, com Reels de provador, e lançou 20% em toda a coleção de linho.',
   fazendo:['Posta cerca de 5 vezes por semana, quase sempre à noite.','Um Reels de provador teve 3,1 vezes o engajamento normal dela.','No site, 6 peças estão com desconto e o frete é grátis acima de R$ 249.'],
   mudancas:['Lançou promoção: 20% em toda a coleção de linho','Reels de provador teve 3,1x o engajamento normal'],
   rebater:[{titulo:'Mostre o seu provador com peças reais',texto:'Grave um Reels de 20 segundos provando 3 peças de linho, mostrando do P ao GG. Poste na sexta, entre 18h e 21h.'},{titulo:'Responda ao desconto sem baixar preço',texto:'Em vez de 20% em tudo, ofereça a 2ª peça com 15% ou um brinde nas compras acima de R$ 199.'},{titulo:'Destaque o atendimento',texto:'As clientes reclamam da demora dela no WhatsApp. Diga nos Stories que você responde em até 1 hora.'}],
   metas:[{titulo:'Posts por semana',valor:'4',porque:'Ela posta 5; chegar a 4 já reduz a diferença.'},{titulo:'Reels por semana',valor:'2',porque:'É o formato que mais engaja no seu ramo.'},{titulo:'Seguidores em 30 dias',valor:'+300',porque:'Ritmo possível com 4 posts por semana.'}],
   ideia_post:{titulo:'3 looks com 1 peça de linho',formato:'Reels',porque:'O Reels de provador dela teve 3,1x o engajamento normal.',roteiro:['0–3s: "Uma peça, três looks"','3–10s: look para o trabalho','10–17s: look para o fim de semana','17–22s: look para a noite','22–25s: "Do P ao GG, chama no direct"']}}},
 {id:'demo-c2',nome:'Casa Íris Store',ig:'@casairis.exemplo',site:'casairis.exemplo',cidade:'Campinas, SP',
  igd:mkIG('casairis.exemplo','Casa Íris Store',6900,2.6,3.1,[3,7,11,1,5,9],'demo/av2.png','Moda e casa · Peças selecionadas · Retire na loja'),
  site:{ok:true,url:'#',titulo:'Casa Íris Store',fonte:'paginas_de_produto',em_promocao:2,faixa_precos:{min:39.9,mediana:99.9,max:259},promocoes:['Frete grátis acima de R$ 199'],titulos:['Novidades','Vestidos','Casa'],
   produtos:[{nome:'Vestido curto de viscose',preco:129.9,foto:'demo/pr5.jpg',link:'#'},{nome:'Regata básica',preco:49.9,foto:'demo/pr2.jpg',link:'#'},{nome:'Saia midi plissada',preco:139.9,de:169.9,desconto:18,foto:'demo/pr7.jpg',link:'#'},{nome:'Bolsa tiracolo',preco:119.9,foto:'demo/pr8.jpg',link:'#'}]},
  ia:{resumo:'A Casa Íris mantém 3 posts por semana e passou a oferecer frete grátis acima de R$ 199.',fazendo:['Posta cerca de 3 vezes por semana, mais carrosséis.','Frete grátis acima de R$ 199 no site.'],mudancas:['Passou a oferecer frete grátis acima de R$ 199'],
   rebater:[{titulo:'Iguale o frete com uma condição sua',texto:'Ofereça frete grátis para Campinas acima de R$ 179 ou retirada na loja com brinde.'},{titulo:'Carrossel de combinações',texto:'Monte um carrossel com 5 combinações das peças mais vendidas.'}],
   metas:[{titulo:'Carrosséis por semana',valor:'1',porque:'É o formato que ela mais usa e engaja bem.'}],ideia_post:null}},
 {id:'demo-c3',nome:'Lume Boutique',ig:'@lumeboutique.exemplo',site:'',cidade:'Valinhos, SP',
  igd:mkIG('lumeboutique.exemplo','Lume Boutique',2900,4.2,1.4,[4,8,12,6],'demo/av3.png','Boutique de festa · Aluguel e venda',null,9),site:null,
  ia:{resumo:'A Lume Boutique está há mais de uma semana sem postar, mas o público dela reage muito bem quando ela posta.',fazendo:['Posta pouco, cerca de 1 vez por semana.','Engajamento alto: o público dela é fiel.'],mudancas:[],
   rebater:[{titulo:'Ocupe o espaço dela',texto:'Ela está sem postar. Publique esta semana um post sobre looks de festa de fim de ano.'}],metas:[],ideia_post:null}}];

const ML1={ok:true,vendedor:{id:1,apelido:'BELLATRAMA.EXEMPLO'},total:86,em_promocao:14,frete_gratis:52,faixa_precos:{min:49.9,mediana:129.9,max:349.9},
 produtos:[['Vestido midi de linho',169.9,229.9,1,1],['Blusa de algodão com botões',79.9,null,2,1],['Saia evasê',109.9,139.9,3,0],['Bolsa de palha média',139.9,null,4,1],['Vestido longo estampado',219.9,null,5,1],['Camisa de linho',129.9,169.9,6,0]].map((x,i)=>({id:'MLB'+i,nome:x[0],preco:x[1],de:x[2],desconto:x[2]?Math.round((1-x[1]/x[2])*100):0,foto:'demo/pr'+x[3]+'.jpg',link:'#',frete_gratis:!!x[4]}))};
const PR1={quedas:[{nome:'Vestido midi de linho',de:189.9,para:169.9,pct:-11,link:'#',foto:'demo/pr1.jpg',origem:'mercadolivre'},{nome:'Saia evasê',de:129.9,para:119.9,pct:-8,link:'#',foto:'demo/pr3.jpg',origem:'site'}],altas:[{nome:'Bolsa de palha média',de:129.9,para:139.9,pct:8,link:'#',foto:'demo/pr4.jpg',origem:'mercadolivre'}]};
function dadosDe(c){return {versao:7,instagram:c.igd,site:c.site,minha_loja:MINHA,ia:c.ia,mudancas:[],anuncios:{biblioteca:'#'},mercadolivre:c.id==='demo-c1'?ML1:null,precos:c.id==='demo-c1'?PR1:{quedas:[],altas:[]}}}
/* histórico de 30 dias para os gráficos */
const VERIF=[];CONC.forEach((c,k)=>{const g=c.igd;for(let d=29;d>=0;d--){const t=AGORA-d*D-(k+1)*H,seg=Math.round(g.seguidores-d*(k===0?14:k===1?5:2)+((d*7)%5)),eng=Math.round((g.engajamento-0.4+0.4*(30-d)/30+((d*3)%4)/20)*10)/10,meus=Math.round(MINHA.seguidores-d*4+((d*5)%3));
 VERIF.push({id:'v'+k+'-'+d,concorrente_id:c.id,user_id:UID,feita_em:iso(t),dados:d===0?dadosDe(c):{instagram:{seguidores:seg,engajamento:eng}},seg,eng,ps:g.posts_semana,meus})}});

const PLANOS=[{id:'gratis',nome:'Grátis',preco:0,ordem:0,ativo:true,max_lojas:1,max_concorrentes:1,max_termos:0,intervalo_horas:24,ia_mes:5,img_dia:3,recursos:['graficos','gerador','perfil']},
 {id:'loja',nome:'Loja',preco:49,ordem:1,ativo:true,destaque:'Mais escolhido',max_lojas:1,max_concorrentes:3,max_termos:0,intervalo_horas:12,ia_mes:60,img_dia:10,recursos:['graficos','gerador','perfil','alertas','calendario','avaliacoes','resumo_diario','whatsapp']},
 {id:'pro',nome:'Pro',preco:99,ordem:2,ativo:true,max_lojas:1,max_concorrentes:6,max_termos:0,intervalo_horas:6,ia_mes:200,img_dia:15,recursos:['graficos','gerador','perfil','alertas','calendario','avaliacoes','resumo_diario','whatsapp','campanhas','inspiracoes','indice','relatorio','pdf']},
 {id:'agencia',nome:'Agência',preco:249,ordem:3,ativo:true,max_lojas:10,max_concorrentes:3,max_termos:0,intervalo_horas:6,ia_mes:500,img_dia:25,recursos:['graficos','gerador','perfil','alertas','calendario','avaliacoes','resumo_diario','whatsapp','campanhas','inspiracoes','indice','relatorio','pdf','relatorio_mensal','aprovacao','marca_branca']}];

const janela=25*D;
const AL=[['preco','Bella Trama Moda baixou o preço no Mercado Livre: Vestido midi de linho','De R$ 189,90 para R$ 169,90 (-11%)',0],['promocao','Bella Trama Moda lançou promoção','Semana do linho: 20% em toda a coleção',0],['viral','Bella Trama Moda viralizou: Reels com 3,1x a média','Provador ao vivo: 3 looks com a mesma saia.',0],['seguidores','Bella Trama Moda ganhou 46 seguidores desde a última leitura','Vale olhar o que ela postou ou anunciou.',0],
 ['promocao','Casa Íris Store lançou promoção','Frete grátis acima de R$ 199',1],['turbinar','Seu Reels está com 2,4x a sua média','Coleção de linho chegou!',2],['viral','Casa Íris Store viralizou: Carrossel com 2,2x a média','As 5 peças mais vendidas da semana.',1],
 ['seguidores','Lume Boutique ganhou 18 seguidores desde a última leitura','Vale olhar o que ela postou.',2],['promocao','Bella Trama Moda lançou promoção','Frete grátis acima de R$ 249',0],['viral','Lume Boutique viralizou: Imagem com 2,6x a média','Looks de festa para o fim de ano.',2],
 ['seguidores','Casa Íris Store ganhou 27 seguidores desde a última leitura','Vale olhar o que ela postou.',1],['promocao','Casa Íris Store lançou promoção','Saia midi plissada com 18% de desconto',1],['viral','Bella Trama Moda viralizou: Carrossel com 2,1x a média','Como usar o mesmo blazer de 4 jeitos.',0]];
const ALERTAS=AL.map((a,i)=>({id:'al'+i,user_id:UID,empresa_id:EID,tipo:a[0],chave:'k'+i,titulo:a[1],texto:a[2],link:'#',lido:i>3,enviado:true,criado_em:iso(AGORA-Math.round(janela*(i+0.5)/AL.length))}));

const MD=MINHA.ritmo.dias.filter(d=>d.posts).sort((a,b)=>b.media-a.media)[0]||{dia:'Sexta'},MF=MINHA.ritmo.faixas.filter(d=>d.posts).sort((a,b)=>b.media-a.media)[0]||{faixa:'Noite (18h–24h)'},PER={'Manhã (6h–12h)':'de manhã','Tarde (12h–18h)':'à tarde','Noite (18h–24h)':'à noite','Madrugada (0h–6h)':'de madrugada'}[MF.faixa]||'à noite';
const PERFIL_AN={nota:7,gerado_em:iso(AGORA-26*H),diagnostico:'Seu perfil tem fotos bonitas e um público que confia em você, mas posta menos que as concorrentes e usa pouco Reels.',
 comparacao:'As concorrentes postam em média 3,2 vezes por semana; você, 2,5. Seus Reels engajam mais que suas fotos.',fortes:['Fotos claras e com a mesma identidade','Respostas rápidas nos comentários','Bio clara, com cidade e entrega'],fracos:['Poucos Reels','Dias sem postar no meio da semana','Poucas chamadas para o direct'],
 acoes:[{titulo:'Poste 2 Reels por semana',texto:'Provador e "3 looks com 1 peça" são os formatos que mais engajam no seu ramo.'},{titulo:'Use '+MD.dia.toLowerCase()+' '+PER,texto:'É o seu melhor momento: guarde para o lançamento da semana.'},{titulo:'Feche cada legenda com uma pergunta',texto:'Isso puxa comentários e faz o Instagram mostrar o post para mais gente.'}],
 melhor_dia_horario:MD.dia+' '+PER+' é quando seus posts mais engajam.',frequencia_ideal:'4 posts por semana',bio_sugerida:'Moda feminina leve e atemporal em Campinas · Do P ao GG · Entrega rápida · Chama no direct',meu:MINHA};
const CAL={gerado_em:iso(AGORA-20*H),observacao:'Semana com foco em linho e na Black Friday que está chegando.',stories_diarios:'Mostre bastidores da loja, uma enquete de "qual você levaria?" e a peça do dia.',
 semana:[['Segunda','12:00','Carrossel','5 jeitos de usar linho','Fotos das peças com as combinações.','5 jeitos de usar linho no calor. Qual é o seu? Comenta aqui!','Carrosséis de dicas engajam bem às segundas no seu ramo.'],['Terça','19:00','Reels','Provador ao vivo','3 looks com a mesma saia.','Uma saia, três looks. Qual você usaria? Do P ao GG, chama no direct!','O Reels de provador da Bella Trama teve 3,1x o engajamento normal.'],
  ['Quarta','18:30','Post','Cliente feliz','Foto de cliente com depoimento.','Obrigada, Júlia! Ver vocês felizes é o melhor da semana.','Prova social funciona no meio da semana.'],['Quinta','20:00','Stories','Enquete da semana','Qual vestido entra na vitrine?','—','Stories com enquete aumentam as respostas.'],
  ['Sexta','19:00','Reels','Lançamento: coleção de linho','Peças novas em movimento.','Chegou a coleção de linho! Peças leves para os dias quentes. Corre que é pouca quantidade.','Sexta à noite é um dos horários mais fortes do seu ramo.'],['Sábado','10:00','Carrossel','As 5 mais vendidas','Ranking da semana.','As 5 mais vendidas da semana. Tem a sua aí?','Sábado de manhã tem bom alcance para listas.'],['Domingo','17:00','Post','Prévia da Black Friday','Teaser das ofertas.','Black Friday começa sexta. Ative o lembrete!','Antecipa a data antes das concorrentes.']].map(x=>({dia:x[0],horario:x[1],formato:x[2],tema:x[3],ideia:x[4],legenda:x[5]==='—'?'':x[5],porque:x[6]})),
 nicho:DIAS.slice(1).concat(DIAS[0]).map((d,i)=>({dia:d,posts:[6,7,5,6,9,7,4][i],media:[310,290,330,300,460,390,260][i]}))};
const IDX={nicho:'Moda feminina',perfis:23,engajamento:2.8,posts_semana:2.2,seguidores:3600,formatos:{Reels:120,Carrossel:85,Imagem:60},meu:{engajamento:MINHA.engajamento,posts_semana:MINHA.posts_semana,seguidores:MINHA.seguidores},cidade:{nome:'Campinas',uf:'SP',populacao:1139047,ano:2022,lojas_ramo:7},suficiente:true,gerado_em:iso(AGORA-30*H)};
const GOO={eu:{ok:true,nota:4.7,avaliacoes:86,link:'#',reviews:[{autor:'Júlia M.',nota:5,texto:'Atendimento maravilhoso e peças lindas. Voltarei sempre!',quando:'há 1 semana'},{autor:'Renata S.',nota:4,texto:'Gostei muito do vestido, só achei a entrega um pouco demorada.',quando:'há 3 semanas'}]},
 conc:[{nome:'Bella Trama Moda',ok:true,nota:4.4,avaliacoes:312,link:'#'},{nome:'Casa Íris Store',ok:true,nota:4.6,avaliacoes:128,link:'#'},{nome:'Lume Boutique',ok:true,nota:4.8,avaliacoes:41,link:'#'}],
 resumo:{reclamacoes:['Demora para responder no WhatsApp','Falta de tamanhos maiores em algumas peças','Trocas demoradas'],oportunidades:[{titulo:'Mostre a grade completa',texto:'Destaque que você tem do P ao GG em todas as peças.'},{titulo:'Troca rápida',texto:'Explique sua política de troca em um post fixado.'}]}};
const SWIPE=CONC.flatMap(c=>c.igd.posts.filter(p=>p.vezes_media>=1.25).slice(0,2).map(p=>Object.assign({concorrente:c.nome},p)));
const MEUS={produtos:[{nome:'Vestido midi de linho',preco:179.9,foto:'demo/pr1.jpg'},{nome:'Blusa de algodão',preco:79.9,foto:'demo/pr2.jpg'},{nome:'Saia evasê de linho',preco:109.9,foto:'demo/pr3.jpg'},{nome:'Bolsa de palha',preco:139.9,foto:'demo/pr4.jpg'}],gerado_em:iso(AGORA-30*H)};
const ANALISES=[['perfil',PERFIL_AN],['calendario',CAL],['indice',IDX],['google',GOO],['meus_produtos',MEUS]].map(([t,d],i)=>({id:'an'+i,empresa_id:EID,tipo:t,chave:null,dados:d,criado_em:iso(AGORA-(i+1)*H)}))
 .concat(SWIPE.map((p,i)=>({id:'sw'+i,empresa_id:EID,tipo:'swipe',chave:'sw'+i,dados:p,criado_em:iso(AGORA-(i+5)*H)})));

const T={
 perfis:[{id:UID,nome:'Ana Souza',email:'ana@exemplo.com',telefone:'(19) 90000-0000',cpf:'00000000000',nascimento:null,cep:'13000000',endereco:'Rua Exemplo',numero:'100',complemento:'',bairro:'Centro',cidade:'Campinas',uf:'SP',
  whatsapp:'(19) 90000-0000',whatsapp_alertas:true,resumo_canal:'whatsapp',teste_ate:iso(AGORA+5*D+3*H),teste_aplicado:false,criado_em:iso(AGORA-2*D),termos_aceitos_em:iso(AGORA-2*D)}],
 empresas:[{id:EID,user_id:UID,nome_fantasia:'Ateliê Aurora',razao_social:null,cnpj:null,segmento:'Moda feminina',modalidade:'ambas',cidade:'Campinas',instagram:'@atelieaurora.exemplo',site:'atelieaurora.exemplo',principal:true,criado_em:iso(AGORA-2*D),descricao:'Moda feminina com peças em linho e algodão.',logo:'',seguidores:3840,
  marca:{resumo:'Tons de rosa queimado e areia, fotos claras com luz natural e um clima delicado.',cores:[{hex:'#C0587E',nome:'Rosa queimado'},{hex:'#E9D8C4',nome:'Areia'},{hex:'#3A2E39',nome:'Ameixa'}],fundo:'claro',clima:'delicado e feminino',melhorias:[{titulo:'Use o mesmo fundo nas fotos de produto',texto:'Seu feed fica com cara de vitrine'}]},
  voz:{resumo:'Fala próxima e carinhosa, como uma amiga que entende de moda.',tom:'próxima e carinhosa',emojis:'poucos',tamanho:'curtas',regras:''}}],
 concorrentes:CONC.map((c,i)=>({id:c.id,user_id:UID,empresa_id:EID,nome:c.nome,instagram:c.ig,facebook:null,site:c.site||null,mercadolivre:i===0?'BELLATRAMA.EXEMPLO':null,cidade:c.cidade,pausada:false,ultima_verificacao:iso(AGORA-(i+1)*H-12*6e4),criado_em:iso(AGORA-2*D)})),
 verificacoes:VERIF,alertas:ALERTAS,analises:ANALISES,termos:[],aprovacoes:[],assinaturas:[],extras:[],tarefas:[],
 conteudos:[{id:'ct1',empresa_id:EID,tipo:'post',titulo:'Coleção de linho: lançamento',status:'agendado',agendado_para:iso(AGORA+2*D).slice(0,10),criado_em:iso(AGORA-20*H),dados:{titulo:'Coleção de linho: lançamento',formato:'Reels',legenda:'Chegou a coleção de linho! Peças leves para os dias quentes.',hashtags:['modafeminina','linho','campinas']}}],
 planos:PLANOS,
 pacotes:[{id:'mais1',nome:'+1 concorrente',quantidade:1,preco:9.9,ativo:true,ordem:1},{id:'mais5',nome:'+5 concorrentes',quantidade:5,preco:39.9,ativo:true,ordem:2,destaque:'Mais vantajoso'}],
 uso_ia:[{user_id:UID,mes:new Date(AGORA-3*H).toISOString().slice(0,7),total:23}]};

/* respostas prontas do robô */
const GBP={conectado:true,local_nome:'Ateliê Aurora',nota:4.7,total:86,lido_em:iso(AGORA-2*H),metricas:{ligacoes:[38,31],rotas:[64,70],site:[112,90],aparicoes:[5240,4710]},
 avaliacoes:[{id:'g1',autor:'Renata Souza',nota:4,texto:'Gostei muito do vestido, só achei a entrega um pouco demorada.',quando:iso(AGORA-3*D),resposta:''},
  {id:'g2',autor:'Júlia Martins',nota:5,texto:'Atendimento maravilhoso e peças lindas. Voltarei sempre!',quando:iso(AGORA-8*D),resposta:'Obrigada, Júlia! Te esperamos de volta.'},
  {id:'g3',autor:'Carla Lima',nota:5,texto:'Provador confortável e a vendedora ajudou muito com os tamanhos.',quando:iso(AGORA-12*D),resposta:''}]};
const SUG={fonte:'google',nicho:'Moda feminina',cidade:'Campinas',sugestoes:[
 {nome:'Flor de Renda Moda',instagram:'@florderenda.exemplo',site:'',cidade:'Campinas, SP',endereco:'Cambuí, Campinas',nota:4.7,avaliacoes:58,seguidores:4100,posts_semana:3,foto:'demo/s1.png'},
 {nome:'Vitória Moda Casual',instagram:'@vitoriamoda.exemplo',site:'',cidade:'Campinas, SP',endereco:'Taquaral, Campinas',nota:4.5,avaliacoes:96,seguidores:8700,posts_semana:4,foto:'demo/s2.png'},
 {nome:'Clara Linho & Co.',instagram:'@claralinho.exemplo',site:'',cidade:'Campinas, SP',endereco:'Centro, Campinas',nota:4.8,avaliacoes:33,seguidores:2300,posts_semana:2,foto:'demo/s3.png'},
 {nome:'Estação Moda Feminina',instagram:'@estacaomoda.exemplo',site:'',cidade:'Campinas, SP',endereco:'Barão Geraldo, Campinas',nota:4.3,avaliacoes:144,seguidores:15200,posts_semana:6,foto:'demo/s4.png'},
 {nome:'Maré Boutique',instagram:'@mareboutique.exemplo',site:'',cidade:'Valinhos, SP',endereco:'Centro, Valinhos',nota:4.6,avaliacoes:51,seguidores:3400,posts_semana:2,foto:'demo/s5.png'}]};
function gerar(b){const tp=b.tipo||'post';const base={formato:{post:'Post',roteiro:'Reels',stories:'Stories',anuncio:'Anúncio',whatsapp:'WhatsApp',carrossel:'Carrossel'}[tp]||'Post',quando:'Sexta, 19h',baseado_em:'Reels de provador da Bella Trama com 3,1x o engajamento normal'};
 if(tp==='whatsapp')return {tipo:tp,itens:[Object.assign({},base,{titulo:'Lista de transmissão: linho',legenda:'Oi! Aqui é a Ana, do Ateliê Aurora. Chegou a coleção de linho, do P ao GG. Quer que eu te mande as fotos das peças? Responde aqui!'}),Object.assign({},base,{titulo:'Status do WhatsApp',legenda:'Linho novo na loja! Peças leves para o calor. Me chama para ver os tamanhos.'})]};
 if(tp==='anuncio')return {tipo:tp,itens:[Object.assign({},base,{titulo:'Anúncio: coleção de linho',legenda:'Linho do P ao GG, com entrega rápida em Campinas. 2ª peça com 15% nesta semana.',stories:['Público: mulheres de 25 a 45 anos em Campinas e região, interesse em moda.','Verba sugerida: R$ 20 por dia, por 5 dias.']})]};
 if(tp==='stories')return {tipo:tp,itens:[Object.assign({},base,{titulo:'Sequência de Stories',legenda:'Bastidores da coleção de linho.',stories:['1. Enquete: "linho ou algodão?"','2. Vídeo curto provando o vestido midi','3. Caixa de perguntas: "qual tamanho você usa?"','4. Link para o direct']})]};
 return {tipo:tp,itens:[Object.assign({},base,{titulo:'3 looks com 1 peça de linho',gancho:'Uma peça, três looks: você usa tudo o que comprar',roteiro:tp==='roteiro'||tp==='post'?['0–3s: "Uma peça, três looks"','3–10s: look para o trabalho','10–17s: look para o fim de semana','17–22s: look para a noite','22–25s: "Do P ao GG, chama no direct"']:[],
  legenda:'Uma peça de linho, três looks diferentes. Qual você usaria? Do P ao GG aqui no Ateliê Aurora. Chama no direct que a gente separa o seu tamanho!',hashtags:['modafeminina','linho','lookdodia','campinas'],stories:['Enquete: qual dos 3 looks?','Caixa de perguntas sobre tamanhos']})],dica:'Poste na sexta entre 18h e 21h: é o seu melhor horário.'}}
async function invoca(body){await new Promise(r=>setTimeout(r,650));const a=body.acao;
 if(!a&&body.concorrente_id){const c=CONC.find(x=>x.id===body.concorrente_id);if(c)return {ok:true,ia_ok:true,site_ok:!!c.site,dados:dadosDe(c)};
  const r=T.concorrentes.find(x=>x.id===body.concorrente_id);if(!r)return {erro:'Concorrente não encontrada'};
  const k=Math.abs([...r.instagram].reduce((s,ch)=>s*31+ch.charCodeAt(0),7))%5,seg=[4100,8700,2300,15200,3400][k];
  const nova={id:r.id,nome:r.nome,site:null,igd:mkIG(r.instagram.replace('@',''),r.nome,seg,[3.1,2.4,4.4,1.9,3.3][k],[3,4,2,6,2][k],[1,3,5,7,9,11],'demo/s'+(k+1)+'.png','Moda feminina · '+(r.cidade||'Campinas')),
   ia:{resumo:r.nome+' posta com frequência e aposta em fotos de produto. Leitura de demonstração.',fazendo:['Posta cerca de '+[3,4,2,6,2][k]+' vezes por semana.'],mudancas:[],rebater:[{titulo:'Mostre o seu diferencial',texto:'Grave um Reels mostrando a grade do P ao GG.'}],metas:[]}};
  CONC.push(nova);return {ok:true,ia_ok:true,site_ok:false,dados:dadosDe(nova)}}
 if(a==='sugerir')return SUG;
 if(a==='gbp_status')return {ativo:true,conectado:true,local_nome:'Ateliê Aurora',escolher:[]};
 if(a==='gbp_painel'||a==='gbp_atualizar')return GBP;
 if(a==='gbp_responder'){const v=GBP.avaliacoes.find(x=>x.id===body.id);if(v)v.resposta=body.texto;return {ok:true}}
 if(a==='responder')return {texto:'Oi, '+String((body.avaliacao||{}).autor||'').split(' ')[0]+'! Obrigada pela avaliação. Sentimos muito pela demora na entrega: já mudamos de transportadora para Campinas. Chama a gente no WhatsApp que resolvemos o que precisar.'};
 if(a==='gerar')return gerar(body);
 if(a==='perfil')return PERFIL_AN;if(a==='calendario')return CAL;if(a==='indice')return IDX;if(a==='google')return GOO;
 if(a==='marca'){const E=T.empresas[0];return Object.assign({},E.marca,{voz:E.voz})}
 return {erro:'Na demonstração, esta ação fica desligada. Crie sua conta grátis para usar com a sua loja.'}}

/* cliente falso do Supabase (só o que o app usa) */
const filtra=(rows,f)=>rows.filter(r=>f.every(([op,k,v])=>op==='eq'?String(r[k])===String(v):op==='in'?v.map(String).includes(String(r[k])):op==='gte'?r[k]>=v:op==='lte'?r[k]<=v:true));
function q(t){let f=[],ord=null,lim=null,modo='select',val=null,um=false,talvez=false,cab=false;const rows=()=>T[t]||(T[t]=[]);
 const run=async()=>{let data;
  if(modo==='insert'){const arr=(Array.isArray(val)?val:[val]).map(v=>Object.assign({id:t.slice(0,2)+Math.random().toString(36).slice(2,8),user_id:UID,criado_em:iso(Date.now())},v));rows().push(...arr);data=arr}
  else if(modo==='update'){data=filtra(rows(),f);data.forEach(r=>Object.assign(r,val))}
  else if(modo==='delete'){const del=filtra(rows(),f);T[t]=rows().filter(r=>!del.includes(r));data=del}
  else if(modo==='upsert'){(Array.isArray(val)?val:[val]).forEach(v=>{const k=rows().findIndex(r=>r.id===v.id);if(k>=0)Object.assign(rows()[k],v);else rows().push(v)});data=[].concat(val)}
  else{data=filtra(rows(),f);if(ord)data=[...data].sort((a,b)=>(a[ord[0]]>b[ord[0]]?1:a[ord[0]]<b[ord[0]]?-1:0)*(ord[1]?1:-1));if(lim)data=data.slice(0,lim)}
  const n=Array.isArray(data)?data.length:null;if(um||talvez)data=data[0]||null;if(cab)data=null;return {data,error:null,count:n}};
 const o={select(c,op){if(op&&op.head)cab=true;return o},eq(k,v){f.push(['eq',k,v]);return o},in(k,v){f.push(['in',k,v]);return o},gte(k,v){f.push(['gte',k,v]);return o},lte(k,v){f.push(['lte',k,v]);return o},
  neq(){return o},gt(){return o},lt(){return o},not(){return o},is(){return o},or(){return o},ilike(){return o},match(){return o},range(){return o},
  order(k,op){if(!ord)ord=[k,!op||op.ascending!==false];return o},limit(n){lim=n;return o},single(){um=true;return o},maybeSingle(){talvez=true;return o},
  insert(v){modo='insert';val=v;return o},update(v){modo='update';val=v;return o},delete(){modo='delete';return o},upsert(v){modo='upsert';val=v;return o},then(a,b){return run().then(a,b)}};return o}
const U={id:UID,email:'ana@exemplo.com',email_confirmed_at:iso(AGORA-2*D),user_metadata:{nome:'Ana Souza'}},S={user:U,access_token:'demo'};
const real=window.supabase;
window.supabase={createClient(){return {from:q,
 rpc:async(n)=>({data:n==='meu_plano'?PLANOS[2]:n==='cpf_disponivel'?true:null,error:null}),
 auth:{getSession:async()=>({data:{session:S}}),getUser:async()=>({data:{user:U}}),onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}}},
  signOut:async()=>{location.href='index.html';return {}},signInWithPassword:async()=>({data:{session:S},error:null}),signUp:async()=>({data:{},error:{message:'Na demonstração não dá para criar conta. Abra o Radar sem o modo demonstração.'}}),
  resend:async()=>({}),verifyOtp:async()=>({data:{},error:null}),resetPasswordForEmail:async()=>({data:{},error:null}),updateUser:async()=>({data:{user:U},error:null})},
 functions:{invoke:async(n,o)=>({data:await invoca((o&&o.body)||{}),error:null})},
 storage:{from(){return {upload:async()=>({data:null,error:{message:'Desligado na demonstração'}}),getPublicUrl:()=>({data:{publicUrl:''}})}}}}},_real:real};

/* links externos ficam desligados (menos o WhatsApp de suporte e os termos) */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href')||'';
 if(/wa\.me|termos\.html|index\.html|app\.html/.test(h)||h.charAt(0)==='#'&&h.length>1)return;
 if(a.target==='_blank'||h==='#'){e.preventDefault();e.stopPropagation();if(typeof toast==='function')toast('Na demonstração, os links externos ficam desligados.')}},true);
})();

const $=s=>document.querySelector(s),KEY='b3x3-suico';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const def=()=>({cfg:{games:5},teams:Array.from({length:7},(_,i)=>({id:'t'+i,name:'Time '+(i+1),pl:['Jogador 1','Jogador 2','Jogador 3'].map(x=>x+' (T'+(i+1)+')'),res:''})),matches:[],byes:[],round:0,nid:1});
let S=(()=>{try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.teams&&x.teams.length==7)return x}catch(e){}return def()})();
let tab='cls',sel=null,sk='p';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const tm=id=>S.teams.find(t=>t.id==id);
function toast(t,er){const e=$('#toast');e.textContent=t;e.className=er?'er':'';e.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.display='none',3500)}

function calc(){
 const T={};S.teams.forEach(t=>T[t.id]={t,pts:0,w:0,l:0,b:0,g:0,pf:0,pa:0,h:null});
 S.byes.forEach(b=>{T[b.team].pts++;T[b.team].b++});
 const D=S.matches.filter(m=>m.done);
 D.forEach(m=>{const A=T[m.a],B=T[m.b];A.g++;B.g++;A.pf+=m.sa;A.pa+=m.sb;B.pf+=m.sb;B.pa+=m.sa;const w=m.sa>m.sb?A:B,l=w==A?B:A;w.w++;w.pts++;l.l++});
 const arr=Object.values(T);arr.forEach(x=>{x.avg=x.g?x.pf/x.g:0;x.diff=x.pf-x.pa});
 const gr={};arr.forEach(x=>(gr[x.pts]=gr[x.pts]||[]).push(x));
 Object.values(gr).forEach(g=>{if(g.length>1)g.forEach(x=>{let w=0,l=0;g.forEach(y=>{if(y!=x)D.forEach(m=>{const i=m.a==x.t.id&&m.b==y.t.id,j=m.b==x.t.id&&m.a==y.t.id;if(i||j){(i?m.sa>m.sb:m.sb>m.sa)?w++:l++}})});x.h=[w,l]})});
 arr.sort((x,y)=>y.pts-x.pts||((y.h?y.h[0]-y.h[1]:0)-(x.h?x.h[0]-x.h[1]:0))||y.avg-x.avg||y.diff-x.diff);
 return arr}

function played(a,b){return S.matches.some(m=>(m.a==a&&m.b==b)||(m.a==b&&m.b==a))}
function gen(){
 if(S.matches.some(m=>!m.done))return toast('Termine os jogos pendentes da rodada atual primeiro.',1);
 const st=calc(),rk={};st.forEach((x,i)=>rk[x.t.id]=i);
 const el=st.filter(x=>x.g<S.cfg.games);
 if(el.length<2)return toast(el.length?'Sobrou só 1 time com jogos a cumprir: faça um jogo extra/amistoso ou reduza a meta.':'Todos os times já cumpriram a meta de partidas.',1);
 const cost=(x,y)=>(played(x.t.id,y.t.id)?1000:0)+Math.abs(x.pts-y.pts)*10+Math.abs(rk[x.t.id]-rk[y.t.id]);
 const best=l=>{if(!l.length)return{c:0,p:[]};const[x,...r]=l;let b=null;r.forEach((y,i)=>{const s=best(r.filter((_,j)=>j!=i)),c=cost(x,y)+s.c;if(!b||c<b.c)b={c,p:[[x,y],...s.p]}});return b};
 let bye=null,res;
 if(el.length%2){const mb=Math.min(...el.map(x=>x.b));
  el.filter(x=>x.b==mb).sort((a,b)=>rk[b.t.id]-rk[a.t.id]).forEach(c=>{const r=best(el.filter(y=>y!=c));if(!res||r.c<res.c){res=r;bye=c}})}
 else res=best(el);
 S.round++;
 res.p.forEach(([x,y])=>S.matches.push({id:S.nid++,round:S.round,a:x.t.id,b:y.t.id,done:false,sa:0,sb:0,st:{}}));
 if(bye)S.byes.push({round:S.round,team:bye.t.id});
 save();render();toast('Rodada '+S.round+' gerada.')}
function undoRound(){
 if(!S.round||S.matches.some(m=>m.round==S.round&&m.done))return toast('Só é possível desfazer uma rodada sem resultados lançados.',1);
 S.matches=S.matches.filter(m=>m.round!=S.round);S.byes=S.byes.filter(b=>b.round!=S.round);S.round--;save();render()}

function stats(){
 const P={};S.teams.forEach(t=>t.pl.forEach((n,i)=>P[t.id+'-'+i]={n,t:t.name,g:0,p:0,a:0,r:0}));
 S.matches.filter(m=>m.done).forEach(m=>[m.a,m.b].forEach(tid=>[0,1,2].forEach(i=>{const k=tid+'-'+i,v=(m.st||{})[k]||[0,0,0],x=P[k];x.g++;x.p+=v[0];x.a+=v[1];x.r+=v[2]})));
 return Object.values(P)}
const f1=x=>x.toFixed(1).replace('.',',');

function vCls(){
 const st=calc(),G=S.cfg.games,n=7,tot=Math.floor(n*G/2),done=S.matches.filter(m=>m.done).length,pend=S.matches.length-done;
 const odd=(n*G)%2,pr=Math.min(100,Math.round(done/tot*100));
 let h=`<div class="card"><h2>Configuração</h2><div class="row"><label for="cg">Partidas por time:</label><select id="cg" style="width:auto" onchange="S.cfg.games=+this.value;save();render()">${[2,3,4,5,6].map(v=>`<option ${v==G?'selected':''}>${v}</option>`).join('')}</select></div>
 <div class="mut" style="margin-top:6px">Meta: ${tot} jogos no total · ${done} disputados · ${pend} pendentes · ${S.round} rodada(s) · ${S.byes.length} BYE(s)</div><div class="bar"><i style="width:${pr}%"></i></div>`;
 if(odd)h+=`<div class="warn">Com 7 times e ${G} jogos cada, são ${n*G} participações — número ímpar, então 1 time ficará sem fechar a meta. Escolha um número par de partidas (4 ou 6) ou programe 1 jogo extra/amistoso para fechar sem sobra.</div>`;
 h+=`<div class="warn" style="background:var(--bg);color:var(--mu)">BYE = 1 ponto, mas não conta como jogo, média, saldo ou estatística individual. Desempate: confronto direto → média de pontos por jogo → saldo.</div></div>
 <div class="card"><h2>Classificação geral</h2><div class="tw"><table><tr><th>#</th><th class="l">Time</th><th>Pts</th><th>V</th><th>D</th><th>BYE</th><th>J</th><th title="Confronto direto entre os empatados em pontos">C. direto</th><th>Média</th><th>Saldo</th></tr>`;
 st.forEach((x,i)=>h+=`<tr class="${i<1?'top':''}"><td>${i+1}</td><td class="l"><b>${esc(x.t.name)}</b></td><td class="pts">${x.pts}</td><td>${x.w}</td><td>${x.l}</td><td>${x.b}</td><td>${x.g}</td><td>${x.h?x.h[0]+'V–'+x.h[1]+'D':'—'}</td><td>${f1(x.avg)}</td><td>${x.diff>0?'+':''}${x.diff}</td></tr>`);
 return h+`</table></div></div><div class="card"><h2>Dados</h2><div class="row"><button class="g" onclick="bkp(1)">Exportar JSON</button><button class="g" onclick="bkp(0)">Importar JSON</button><button class="g" onclick="sample()">Carregar exemplo</button><button class="d" id="rs" onclick="reset()">Resetar torneio</button></div></div>`}

function vRod(){
 let h=`<div class="card"><h2>Rodadas e pareamentos</h2><div class="row"><button onclick="gen()">Gerar próxima rodada</button><button class="g" onclick="undoRound()">Desfazer última rodada</button></div><p class="mut">O sistema junta times com pontuação parecida, evita repetir adversários e dá o BYE a quem ainda tem menos folgas.</p></div>`;
 if(!S.round)h+='<div class="card">Nenhuma rodada ainda. Clique em “Gerar próxima rodada”.</div>';
 for(let r=S.round;r>=1;r--){
  const ms=S.matches.filter(m=>m.round==r),by=S.byes.find(b=>b.round==r);
  h+=`<div class="card"><h3>Rodada ${r}</h3>`;
  ms.forEach(m=>{const A=tm(m.a),B=tm(m.b);h+=`<div class="match"><div class="t ${m.done&&m.sa>m.sb?'':''}">${m.done&&m.sa>m.sb?'<b class="w">'+esc(A.name)+'</b>':esc(A.name)}</div><div class="sc">${m.done?m.sa+' × '+m.sb:'× '}</div><div class="t" style="text-align:right">${m.done&&m.sb>m.sa?'<b class="w">'+esc(B.name)+'</b>':esc(B.name)}</div><span class="chip ${m.done?'':'p'}">${m.done?'Finalizado':'Pendente'}</span><button class="s g" onclick="go(${m.id})">${m.done?'Editar':'Registrar'}</button></div>`});
  if(by)h+=`<div style="padding-top:10px"><span class="chip b">BYE</span> ${esc(tm(by.team).name)} folga e ganha 1 ponto</div>`;
  h+='</div>'}
 return h}
function go(id){sel=id;tab='reg';render();scrollTo(0,0)}

function vReg(){
 const ms=S.matches.slice().sort((a,b)=>b.round-a.round||a.id-b.id);
 if(!ms.length)return '<div class="card">Gere uma rodada na aba “Rodadas” para lançar resultados.</div>';
 if(!ms.find(m=>m.id==sel))sel=(ms.find(m=>!m.done)||ms[0]).id;
 const m=S.matches.find(x=>x.id==sel),A=tm(m.a),B=tm(m.b);
 const side=(t,sc,k)=>`<div class="card" style="margin:0"><div class="row"><h3 class="grow">${esc(t.name)}</h3><label class="mut" for="${k}">Placar</label><input type="number" id="${k}" min="0" inputmode="numeric" value="${m.done?sc:''}"></div><div class="tw st"><table style="min-width:300px"><tr><th class="l">Jogador</th><th>Pts</th><th>Ast</th><th>Reb</th></tr>${[0,1,2].map(i=>{const pid=t.id+'-'+i,v=(m.st||{})[pid]||['','',''];return `<tr><td class="l">${esc(t.pl[i])}</td>${['p','a','r'].map((c,j)=>`<td><input type="number" min="0" inputmode="numeric" id="${c}-${pid}" value="${m.done?v[j]:''}"></td>`).join('')}</tr>`}).join('')}</table></div></div>`;
 return `<div class="card"><h2>Registrar / editar resultado</h2><label class="mut" for="ms">Partida</label><select id="ms" onchange="sel=+this.value;render()">${ms.map(x=>`<option value="${x.id}" ${x.id==sel?'selected':''}>R${x.round}: ${esc(tm(x.a).name)} × ${esc(tm(x.b).name)} (${x.done?x.sa+'–'+x.sb:'pendente'})</option>`).join('')}</select></div>
 <div class="grid">${side(A,m.sa,'sa')}${side(B,m.sb,'sb')}</div><div class="row" style="margin:14px 0"><button onclick="saveM()">Salvar partida</button>${m.done?'<button class="g" onclick="clearM()">Limpar resultado</button>':''}</div><p class="mut">Jogo até 21 pontos ou tempo esgotado; não há empate (vale prorrogação). Pontos, assistências e rebotes são opcionais, mas alimentam as estatísticas.</p>`}
function saveM(){
 const m=S.matches.find(x=>x.id==sel),a=$('#sa').value,b=$('#sb').value,sa=+a,sb=+b;
 if(a===''||b===''||!Number.isInteger(sa)||!Number.isInteger(sb)||sa<0||sb<0)return toast('Informe os dois placares com números inteiros, 0 ou mais.',1);
 if(sa==sb)return toast('Não pode haver empate. Ajuste o placar (prorrogação).',1);
 const st={},sum=[0,0];let bad=0;
 [m.a,m.b].forEach((tid,k)=>[0,1,2].forEach(i=>{const pid=tid+'-'+i,v=['p','a','r'].map(c=>{const x=$('#'+c+'-'+pid).value;return x===''?0:+x});if(v.some(x=>!Number.isInteger(x)||x<0))bad=1;st[pid]=v;sum[k]+=v[0]}));
 if(bad)return toast('Estatísticas devem ser números inteiros, 0 ou mais.',1);
 Object.assign(m,{sa,sb,st,done:true});save();render();
 toast(sum[0]!=sa||sum[1]!=sb?'Salvo, mas a soma dos pontos individuais não bate com o placar. Confira.':'Partida salva.',sum[0]!=sa||sum[1]!=sb)}
function clearM(){const m=S.matches.find(x=>x.id==sel);Object.assign(m,{done:false,sa:0,sb:0,st:{}});save();render();toast('Resultado removido.')}

function vTim(){
 let h='<div class="card"><h2>Times e jogadores</h2><p class="mut">Edite nomes à vontade; as alterações são salvas na hora.</p></div><div class="grid" style="margin-bottom:14px">';
 S.teams.forEach((t,ti)=>{h+=`<div class="card" style="margin:0"><label class="mut" for="n${ti}">Time ${ti+1}</label><input id="n${ti}" value="${esc(t.name)}" oninput="S.teams[${ti}].name=this.value;save()" style="font-weight:700;margin-bottom:6px">${t.pl.map((p,i)=>`<input aria-label="Jogador ${i+1}" value="${esc(p)}" oninput="S.teams[${ti}].pl[${i}]=this.value;save()" style="margin-top:5px">`).join('')}<input aria-label="Reservas" placeholder="Reservas (opcional)" value="${esc(t.res)}" oninput="S.teams[${ti}].res=this.value;save()" style="margin-top:5px"></div>`});
 h+='</div>';
 const key={p:'Pontos',a:'Assistências',r:'Rebotes'},P=stats().sort((x,y)=>(y.g?y[sk]/y.g:0)-(x.g?x[sk]/x.g:0)||y[sk]-x[sk]);
 h+=`<div class="card"><h2>Estatísticas individuais</h2><div class="row"><label for="sk">Ordenar por média de:</label><select id="sk" style="width:auto" onchange="sk=this.value;render()">${Object.entries(key).map(([k,v])=>`<option value="${k}" ${k==sk?'selected':''}>${v}</option>`).join('')}</select></div><div class="tw"><table style="margin-top:8px"><tr><th>#</th><th class="l">Jogador</th><th class="l">Time</th><th>J</th><th>Pts</th><th>Ast</th><th>Reb</th><th>Pts/j</th><th>Ast/j</th><th>Reb/j</th></tr>`;
 P.forEach((x,i)=>{const d=v=>x.g?f1(v/x.g):'–';h+=`<tr><td>${i+1}</td><td class="l"><b>${esc(x.n)}</b></td><td class="l">${esc(x.t)}</td><td>${x.g}</td><td>${x.p}</td><td>${x.a}</td><td>${x.r}</td><td class="pts">${d(x.p)}</td><td>${d(x.a)}</td><td>${d(x.r)}</td></tr>`});
 return h+'</table></div></div>'}

const TABS=[['cls','Classificação'],['rod','Rodadas'],['reg','Registrar'],['tim','Times e stats']];
function render(){
 $('#nv').innerHTML=TABS.map(([k,v])=>`<a href="#${k}" class="${k==tab?'on':''}">${v}</a>`).join('');
 $('#m').innerHTML={cls:vCls,rod:vRod,reg:vReg,tim:vTim}[tab]()}
$('#nv').addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();tab=a.getAttribute('href').slice(1);render();scrollTo(0,0)}});

function bkp(ex){$('#bk').value=ex?JSON.stringify(S,null,1):'';$('#ov').style.display='flex'}
function cp(){const t=$('#bk');t.select();try{document.execCommand('copy');toast('JSON copiado.')}catch(e){toast('Selecione o texto e copie manualmente.',1)}}
function dl(){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('#bk').value],{type:'application/json'}));a.download='basquete3x3.json';a.click()}catch(e){}toast('Se o download não iniciar, use “Copiar”.')}
function imp(txt){try{const x=JSON.parse(txt);if(!x.teams||x.teams.length!=7||!x.matches||!x.cfg)throw 0;S=x;save();$('#ov').style.display='none';render();toast('Torneio importado.')}catch(e){toast('JSON inválido para este torneio.',1)}}
function impT(){imp($('#bk').value)}
$('#fl').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>imp(r.result);r.readAsText(f);e.target.value=''};
function reset(){const b=$('#rs');if(b.dataset.c){S=def();save();render();return toast('Torneio resetado.')}b.dataset.c=1;b.textContent='Clique de novo para confirmar';setTimeout(()=>{b.dataset.c='';b.textContent='Resetar torneio'},3500)}

function sample(){
 const N=['Cestinhas','Tornado','Quadra Livre','Trio Elétrico','Rebote Fatal','Bola Alta','Sem Pressão'],J=['Lucas','Marina','Davi','Bia','Caio','Léo','Nina','Theo','Gabi','Rafa','Duda','Iago','Lia','Enzo','Maya','Pedro','Sofia','Hugo','Alice','João','Bruna'];
 S=def();S.teams.forEach((t,i)=>{t.name=N[i];t.pl=[0,1,2].map(k=>J[i*3+k]);t.res=''});
 const rnd=n=>Math.floor(Math.random()*n);
 const fill=m=>{const w=rnd(2),lo=8+rnd(11);m.sa=w?21:lo;m.sb=w?lo:21;m.st={};[[m.a,m.sa],[m.b,m.sb]].forEach(([t,sc])=>{let l=sc;[0,1,2].forEach(i=>{const p=i==2?l:rnd(l+1);l-=p;m.st[t+'-'+i]=[p,rnd(6),rnd(9)]})});m.done=true};
 for(let r=0;r<2;r++){gen();S.matches.filter(m=>!m.done).forEach(fill)}
 tab='cls';save();render();toast('Exemplo carregado com 2 rodadas simuladas.')}
render();

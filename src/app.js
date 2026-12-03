(function(){
const $=s=>document.querySelector(s);
const U=META.upl;
const LOCS=["USAQUEN","CHAPINERO","SANTA FE","SAN CRISTOBAL","USME","TUNJUELITO","BOSA","KENNEDY","FONTIBON","ENGATIVA","SUBA","BARRIOS UNIDOS","TEUSAQUILLO","LOS MARTIRES","ANTONIO NARIÑO","PUENTE ARANDA","CANDELARIA","RAFAEL URIBE URIBE","CIUDAD BOLIVAR"];
const LOCNICE=["Usaquén","Chapinero","Santa Fe","San Cristóbal","Usme","Tunjuelito","Bosa","Kennedy","Fontibón","Engativá","Suba","Barrios Unidos","Teusaquillo","Los Mártires","Antonio Nariño","Puente Aranda","La Candelaria","Rafael Uribe Uribe","Ciudad Bolívar"];
const CAUTION=new Set(["UPL02","UPL06","UPL07"]);
// geometry
const COS=Math.cos(4.65*Math.PI/180);
U.forEach(u=>{u.code=u.c;
  u.rings=u.g.split(';').map(r=>{let x=0,y=0;return r.trim().split(' ').map(p=>{const [dx,dy]=p.split(',').map(Number);x+=dx;y+=dy;return [x*COS,-y]})});
  const pts=u.rings.flat();u.bb=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
  u.d=u.rings.map(r=>'M'+r.map(p=>p[0].toFixed(0)+' '+p[1].toFixed(0)).join('L')+'Z').join('');
  // label point: centroid of largest ring
  const r=u.rings[0];let a=0,cx=0,cy=0;for(let i=0,j=r.length-1;i<r.length;j=i++){const f=r[j][0]*r[i][1]-r[i][0]*r[j][1];a+=f;cx+=(r[j][0]+r[i][0])*f;cy+=(r[j][1]+r[i][1])*f}
  u.c=[cx/(3*a),cy/(3*a)];
});
function bbox(list){return [Math.min(...list.map(u=>u.bb[0])),Math.min(...list.map(u=>u.bb[1])),Math.max(...list.map(u=>u.bb[2])),Math.max(...list.map(u=>u.bb[3]))]}
const BB_ALL=bbox(U), BB_U0=bbox(U.filter(u=>!u.rural));
const BB_URB=[Math.max(BB_U0[0],(-74.222+75)*1e4*COS),Math.max(BB_U0[1],-4.832*1e4),Math.min(BB_U0[2],(-74.012+75)*1e4*COS),Math.min(BB_U0[3],-4.468*1e4)];
let XS=null,V=[],st={vi:0,ci:0,sel:null,loc:-1,sort:'chg',dir:-1};
const svgNS='http://www.w3.org/2000/svg';
const unum=u=>parseInt(u.code.slice(3),10);
const labMode=()=>$('#labels').value;
function buildMap(svg,yr){
  svg.innerHTML='';
  const defs=document.createElementNS(svgNS,'defs');
  defs.innerHTML=`<pattern id="h${yr}" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" style="stroke:var(--hatch)" stroke-width="2.2"/></pattern>`;
  svg.appendChild(defs);
  const g=document.createElementNS(svgNS,'g');svg.appendChild(g);
  const gh=document.createElementNS(svgNS,'g');gh.setAttribute('pointer-events','none');svg.appendChild(gh);
  const gx=document.createElementNS(svgNS,'g');gx.setAttribute('pointer-events','none');svg.appendChild(gx);
  const gl=document.createElementNS(svgNS,'g');svg.appendChild(gl);
  U.forEach((u,i)=>{
    const p=document.createElementNS(svgNS,'path');p.setAttribute('d',u.d);p.setAttribute('class','u');p.dataset.i=i;p.setAttribute('tabindex','0');p.setAttribute('aria-label',u.n);g.appendChild(p);
    const h=document.createElementNS(svgNS,'path');h.setAttribute('d',u.d);h.setAttribute('fill',`url(#h${yr})`);h.setAttribute('fill-opacity','.55');h.setAttribute('stroke','none');gh.appendChild(h);
    const xo=document.createElementNS(svgNS,'path');xo.setAttribute('d',u.d);xo.setAttribute('class','xo');xo.setAttribute('visibility','hidden');gx.appendChild(xo);
    const t=document.createElementNS(svgNS,'g');t.setAttribute('class','lab');
    t.innerHTML=`<circle class="mk" cx="${u.c[0]}" cy="${u.c[1]}"/><text class="num" x="${u.c[0]}" y="${u.c[1]}" text-anchor="middle" dominant-baseline="central">${unum(u)}</text><text class="nm" x="${u.c[0]}" y="${u.c[1]}" text-anchor="middle">${u.n}</text><text class="xb" x="${u.c[0]}" y="${u.c[1]}" text-anchor="middle"></text>`;gl.appendChild(t);
    p.addEventListener('mousemove',e=>showTip(e,i));p.addEventListener('mouseleave',()=>$('#tip').hidden=true);
    p.addEventListener('click',()=>selectUpl(i));p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectUpl(i)}});
  });
  svg._p=[...g.children];svg._h=[...gh.children];svg._t=[...gl.children];svg._x=[...gx.children];
}
function setView(){
  const bb=$('#rural').checked?BB_ALL:BB_URB;const pad=(bb[2]-bb[0])*0.03;
  const vb=[bb[0]-pad,bb[1]-pad,bb[2]-bb[0]+2*pad,bb[3]-bb[1]+2*pad];
  const k=vb[2]/430; // font scale
  for(const id of ['#m21','#m25','#mvar','#mbv']){const s=$(id);s.setAttribute('viewBox',vb.join(' '));s.style.setProperty('--k',k);s._t.forEach(t=>{const [c,n,m,xb]=t.children;c.setAttribute('r',8.5*k);xb.style.fontSize=(10.5*k)+'px';xb.style.strokeWidth=(2.6*k)+'px';xb.setAttribute('dy',(-11*k));n.style.fontSize=(10*k)+'px';m.style.fontSize=(9.5*k)+'px';m.style.strokeWidth=(2.4*k)+'px'})}
}
// helpers
const nf1=new Intl.NumberFormat('es-CO',{maximumFractionDigits:1,minimumFractionDigits:1});
const nf0=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
const nf2=new Intl.NumberFormat('es-CO',{maximumFractionDigits:2,minimumFractionDigits:2});
function isMoney(v){return v.u==='prom'&&Math.abs(v.bog[0][2]||v.bog[0][0]||0)>=1000}
function fmt(v,x){if(x==null)return '–';if(v.u==='%')return nf1.format(x)+' %';if(isMoney(v))return '$'+nf0.format(x);return nf2.format(x)}
function valid(x,cv){return x!=null&&!(x===0&&!cv)}
function cell(v,ci,i){const a=v.v21[ci][i],ca=v.c21[ci][i],b=v.v25[ci][i],cb=v.c25[ci][i];return {a:valid(a,ca)?a:null,ca,b:valid(b,cb)?b:null,cb}}
function change(v,c){
  if(c.a==null||c.b==null)return null;
  const d=c.b-c.a;let z=null;
  if(c.ca&&c.cb){const se=Math.hypot(c.a*c.ca/100,c.b*c.cb/100);if(se>0)z=d/se}
  const rel=c.a?100*d/Math.abs(c.a):null;
  return {d,z,rel,sig:z==null?'nd':(Math.abs(z)>=1.96?(d>0?'up':'down'):'ns')};
}
function chgTxt(v,ch){if(!ch)return '–';if(v.u==='%')return (ch.d>0?'+':'')+nf1.format(ch.d)+' pp';if(isMoney(v))return (ch.rel>0?'+':'')+nf1.format(ch.rel)+' %';return (ch.d>0?'+':'')+nf2.format(ch.d)}
const SIGTXT={up:'Sube (significativo)',down:'Baja (significativo)',ns:'Sin cambio significativo',nd:'Sin prueba (falta CV)'};
function sigChip(ch){if(!ch)return '<span class="sig ns">Sin dato</span>';const k=ch.sig==='nd'?'ns':ch.sig;return `<span class="sig ${k}">${SIGTXT[ch.sig]}</span>`}
// color scale
let breaks=[];const SW=['--s1','--s2','--s3','--s4','--s5'];
function computeBreaks(v,ci){
  const vals=[];U.forEach((u,i)=>{const c=cell(v,ci,i);if(c.a!=null)vals.push(c.a);if(c.b!=null)vals.push(c.b)});
  vals.sort((x,y)=>x-y);if(!vals.length){breaks=[];return}
  const q=p=>vals[Math.min(vals.length-1,Math.floor(p*vals.length))];
  let b=[q(.2),q(.4),q(.6),q(.8)];b=b.filter((x,i)=>i===0||x>b[i-1]);
  breaks={b,min:vals[0],max:vals[vals.length-1]};
}
function colorOf(x){if(x==null)return 'var(--nodata)';let k=0;while(k<breaks.b.length&&x>breaks.b[k])k++;const idx=Math.round(k*(4/Math.max(1,breaks.b.length)));return `var(${SW[idx]})`}
// diverging scale for change
const DW=['--d1','--d2','--d3','--d4','--d5'];let vbreak=0;
function chgVal(v,ch){if(!ch)return null;return isMoney(v)?ch.rel:ch.d}
function computeVar(v,ci){const xs=[];U.forEach((u,i)=>{const x=chgVal(v,change(v,cell(v,ci,i)));if(x!=null&&isFinite(x))xs.push(Math.abs(x))});xs.sort((a,b)=>a-b);vbreak=xs.length?xs[Math.min(xs.length-1,Math.floor(.85*xs.length))]:0;if(!vbreak)vbreak=1}
function varColor(x){if(x==null||!isFinite(x))return 'var(--nodata)';const t=x/vbreak;const k=t<=-0.5?0:t<-0.1?1:t<=0.1?2:t<0.5?3:4;return `var(${DW[k]})`}
function varTxt(v,x){if(x==null)return '–';return (x>0?'+':'')+(isMoney(v)?nf1.format(x)+' %':v.u==='%'?nf1.format(x)+' pp':nf2.format(x))}
// UI population
function themes(){const order=['Indicadores compuestos','Gasto del hogar (componentes)'];const t=[...new Set(V.map(v=>v.t))];return order.concat(t.filter(x=>!order.includes(x)).sort((a,b)=>a.localeCompare(b,'es')))}
function fillInd(){
  const t=$('#tema').value,q=$('#q').value.trim().toLowerCase();
  const list=V.map((v,i)=>[v,i]).filter(([v])=>(q?(v.d+' '+v.id+' '+v.k21).toLowerCase().includes(q):v.t===t));
  const sel=$('#ind');sel.innerHTML='';
  let lastSg=null,grp=sel;
  list.forEach(([v,i])=>{
    const key=q?v.t:(v.sg||null);
    if(key&&key!==lastSg){grp=document.createElement('optgroup');grp.label=key;sel.appendChild(grp);lastSg=key}
    const o=document.createElement('option');o.value=i;o.textContent=v.d.length>120?v.d.slice(0,118)+'…':v.d;(key?grp:sel).appendChild(o)
  });
  if(!list.length){const o=document.createElement('option');o.textContent='Sin resultados';o.disabled=true;sel.appendChild(o);return}
  if(!list.some(([v,i])=>i===st.vi)){st.vi=list[0][1]}
  sel.value=st.vi;fillCat();
}
function fillCat(){
  const v=V[st.vi],sel=$('#cat');sel.innerHTML='';
  v.cats.forEach((c,i)=>{const o=document.createElement('option');o.value=i;o.textContent=c;sel.appendChild(o)});
  const pref=v.cats.findIndex(c=>/^s[ií]$/i.test(c));st.ci=pref>=0?pref:0;sel.value=st.ci;sel.disabled=v.cats.length<2;render();
}
function notes(v){
  const n=[];
  if(v.t.startsWith('Gasto'))n.push('La EM 2025 no publica los agregados de gasto del hogar que sí trae 2021 (gasto corriente, por rubro y per cápita). Aquí están los componentes de gasto que la base 2025 sí reporta como pregunta y que tienen par en 2021. Montos en pesos corrientes: el cambio incluye la inflación.');
  if(v.id==='td')n.push('2021 no trae desocupados por UPL; la tasa se deriva de la tasa de ocupación y la de participación (1 − TO/TGP), por eso no tiene CV ni prueba de significancia.');
  if(v.id==='n_ingpcugaj13')n.push('El ingreso cambia de código entre años (n_ingpcugaj8 en 2021, n_ingpcugaj13 en 2025): confirmar con SDP que la imputación sea la misma. Pesos corrientes.');
  if(/^n_(pobre_monetario|pobre_extremo)$/.test(v.id))n.push('Caída fuerte entre años: 2021 fue año pospandemia y conviene confirmar con SDP que las líneas de pobreza sean equivalentes.');
  if(v.est==='Categorías distintas')n.push('Las categorías de esta pregunta cambiaron entre años; solo se muestran las que existen en ambos.');
  if(v.est==='Recodificado (mismo concepto)')n.push(`Mismo concepto con otro código (2021: ${v.k21}; 2025: ${v.id}).`);
  return n.join(' ');
}
function render(){
  const v=V[st.vi],ci=st.ci;
  $('#indTitle').textContent=v.d;
  const chips=[`<span class="chip">${v.t}${v.sg?' · '+v.sg:''}</span>`,`<span class="chip">${v.u==='%'?'Porcentaje: '+v.cats[ci]:(isMoney(v)?'Promedio en pesos corrientes':'Promedio')}</span>`,`<span class="chip">2021: ${v.h21}</span>`,`<span class="chip">2025: ${v.h25}</span>`];
  let low=0,tot=0;U.forEach((u,i)=>{const c=cell(v,ci,i);[[c.a,c.ca],[c.b,c.cb]].forEach(([x,cv])=>{if(x!=null){tot++;if(cv>15)low++}})});
  if(tot&&low/tot>.5)chips.push(`<span class="chip warn">${Math.round(100*low/tot)} % de las cifras con CV &gt; 15 %: leer con cautela</span>`);
  $('#indChips').innerHTML=chips.join('');$('#indNote').textContent=notes(v);
  const B=v.bog[ci];
  const bf=(x,cv,n)=>`<strong>${fmt(v,x)}</strong><span>Bogotá${cv?'<br><i>CV '+nf1.format(cv)+' %</i>':''}${n!=null?`<br><i>${nlab(v,n)}</i>`:''}</span>`;
  $('#bog21').innerHTML=bf(B[0],B[1],hasN(v)?cntB(v,ci,21):null);$('#bog25').innerHTML=bf(B[2],B[3],hasN(v)?cntB(v,ci,25):null);
  computeBreaks(v,ci);
  const hatch=$('#hatch').checked,labels=labMode()!=='no';
  ['#m21','#m25','#mvar','#mbv'].forEach(id=>$(id).dataset.lab=labMode()==='num'?'num':'nm');
  const hl=st.loc>=0?new Set(U.filter(u=>u.l.some(([n,p])=>n===LOCS[st.loc]&&p>=5)).map(u=>u.c)):null;
  [['#m21','a','ca'],['#m25','b','cb']].forEach(([id,k,kc])=>{
    const s=$(id);
    U.forEach((u,i)=>{const c=cell(v,ci,i);const p=s._p[i];p.setAttribute('fill',colorOf(c[k]));
      p.classList.toggle('hl',!!(hl&&hl.has(u.c)));p.classList.toggle('on',st.sel===i);
      s._h[i].setAttribute('visibility',hatch&&c[k]!=null&&c[kc]>15?'visible':'hidden');
      s._t[i].setAttribute('visibility',(labels||st.sel===i||(hl&&hl.has(u.c)))?'visible':'hidden');});
    if(st.sel!=null)s._p[st.sel].parentNode.appendChild(s._p[st.sel]);
  });
  computeVar(v,ci);const dim=$('#dimns').checked,sv=$('#mvar');
  U.forEach((u,i)=>{const ch=change(v,cell(v,ci,i)),x=chgVal(v,ch),p=sv._p[i];p.setAttribute('fill',varColor(x));
    p.setAttribute('fill-opacity',dim&&ch&&ch.sig==='ns'?'.35':'1');
    p.classList.toggle('hl',!!(hl&&hl.has(u.c)));p.classList.toggle('on',st.sel===i);sv._h[i].setAttribute('visibility','hidden');
    sv._t[i].setAttribute('visibility',(labels||st.sel===i||(hl&&hl.has(u.c)))?'visible':'hidden')});
  if(st.sel!=null)sv._p[st.sel].parentNode.appendChild(sv._p[st.sel]);
  const XT=extremes(v,ci),showX=$('#showX').checked;
  U.forEach((u,i)=>{const f=showX?XT.flag.get(i):null,xo=sv._x[i],xb=sv._t[i].children[3];
    xo.setAttribute('visibility',f?'visible':'hidden');xo.setAttribute('class','xo'+(f&&f.contra?' contra':'')+(f&&f.atip?' atip':''));
    xb.textContent=f?f.badge:'';if(f)sv._t[i].setAttribute('visibility','visible')});
  renderX(v,XT,showX);
  const Bv=v.bog[ci],chB=change(v,{a:Bv[0],ca:Bv[1],b:Bv[2],cb:Bv[3]});
  $('#bogvar').innerHTML=`<strong>${varTxt(v,chgVal(v,chB))}</strong><span>Bogotá${isMoney(v)?'<br><i>variación nominal</i>':''}${chB&&chB.sig!=='nd'?'<br><i>'+(chB.sig==='ns'?'sin cambio significativo':'cambio significativo')+'</i>':''}</span>`;
  const vb=vbreak,lab=[`≤ ${varTxt(v,-vb/2)}`,`${varTxt(v,-vb/2)} a ${varTxt(v,-vb/10)}`,`± ${varTxt(v,vb/10).replace('+','')}`,`${varTxt(v,vb/10)} a ${varTxt(v,vb/2)}`,`≥ ${varTxt(v,vb/2)}`];
  $('#legendVar').innerHTML=DW.map((d,k)=>`<span class="sw"><i style="background:var(${d})"></i>${lab[k]}</span>`).join('')+`<span class="sw">${isMoney(v)?'Variación % nominal':v.u==='%'?'Puntos porcentuales':'Diferencia'}${dim?'; atenuadas: sin cambio significativo':''}</span>`;
  // legend
  const L=[];if(breaks.b){const edges=[breaks.min,...breaks.b,breaks.max];const n=breaks.b.length+1;
    for(let k=0;k<n;k++){const idx=Math.round(k*(4/Math.max(1,n-1)));L.push(`<span class="sw"><i style="background:var(${SW[idx]})"></i>${fmt(v,edges[k])} – ${fmt(v,edges[k+1])}</span>`)}}
  L.push('<span class="sw"><i style="background:var(--nodata)"></i>Sin dato</span>');
  L.push('<span class="sw"><i style="background:repeating-linear-gradient(45deg,var(--hatch) 0 2px,transparent 2px 6px)"></i>CV &gt; 15 % (poca precisión)</span>');
  L.push('<span class="sw">2021 y 2025: escala común (quintiles)</span>');
  $('#legend').innerHTML=L.join('');
  renderTable();renderDetail();renderCross();renderSelbar();queueExport();
}
function renderTable(){
  const v=V[st.vi],ci=st.ci;
  const rows=U.map((u,i)=>{const c=cell(v,ci,i);return {i,u,c,ch:change(v,c)}});
  const key={na:r=>cntU(v,ci,r.i,21)??-Infinity,nb:r=>cntU(v,ci,r.i,25)??-Infinity,num:r=>unum(r.u),name:r=>r.u.n,a:r=>r.c.a??-Infinity,b:r=>r.c.b??-Infinity,chg:r=>r.ch?(v.u==='prom'&&isMoney(v)?r.ch.rel:r.ch.d):-Infinity}[st.sort];
  rows.sort((x,y)=>{const a=key(x),b=key(y);return (typeof a==='string'?a.localeCompare(b,'es'):a-b)*st.dir});
  const ar=k=>st.sort===k?(st.dir>0?' ▲':' ▼'):'';
  $('#tbl thead').innerHTML=`<tr><th data-k="num">Nº${ar('num')}</th><th data-k="name">UPL${ar('name')}</th><th data-k="a">2021${ar('a')}</th><th>CV</th><th data-k="b">2025${ar('b')}</th><th>CV</th><th data-k="chg">Cambio${ar('chg')}</th><th>Prueba</th>${hasN(v)?`<th data-k="na" title="${v.nref?'Universo de referencia':'Número estimado'} de ${unoun(v)} 2021">${v.nref?'Univ.':'N.º'} 2021${ar('na')}</th><th data-k="nb" title="${v.nref?'Universo de referencia':'Número estimado'} de ${unoun(v)} 2025">${v.nref?'Univ.':'N.º'} 2025${ar('nb')}</th><th>Dif.</th>`:''}</tr>`;
  $('#tbl tbody').innerHTML=rows.map(r=>{const cvs=x=>x==null?'–':`<span class="${x>15?'lp':''}">${nf1.format(x)}</span>`;
    return `<tr data-i="${r.i}" class="${st.sel===r.i?'on':''}"><td><span class="num-b">${unum(r.u)}</span></td><td>${r.u.n}${CAUTION.has(r.u.code)?' *':''}</td><td>${fmt(v,r.c.a)}</td><td>${cvs(r.c.a!=null?r.c.ca:null)}</td><td>${fmt(v,r.c.b)}</td><td>${cvs(r.c.b!=null?r.c.cb:null)}</td><td>${chgTxt(v,r.ch)}</td><td>${r.ch?`<span class="sig ${r.ch.sig==='nd'?'ns':r.ch.sig}">${{up:'↑',down:'↓',ns:'=',nd:'·'}[r.ch.sig]}</span>`:''}</td>${hasN(v)?`<td>${fmtN(cntU(v,ci,r.i,21))}</td><td>${fmtN(cntU(v,ci,r.i,25))}</td><td>${fmtD(dN(cntU(v,ci,r.i,21),cntU(v,ci,r.i,25)))}</td>`:''}</tr>`}).join('');
}
function renderDetail(){
  const v=V[st.vi],ci=st.ci,el=$('#detail');
  if(st.sel==null){
    const B=v.bog[ci];const ch=change(v,{a:B[0],ca:B[1],b:B[2],cb:B[3]});
    el.innerHTML=`<h3>Bogotá</h3><div class="kv"><span></span><span class="h">2021</span><span class="h">2025</span><span class="h">Valor</span><span class="big">${fmt(v,B[0])}</span><span class="big">${fmt(v,B[2])}</span><span class="h">CV</span><span>${B[1]!=null?nf1.format(B[1])+' %':'–'}</span><span>${B[3]!=null?nf1.format(B[3])+' %':'–'}</span>${nRows(v,cntB(v,ci,21),cntB(v,ci,25),v.nb21,v.nb25)}</div><p style="margin:10px 0 6px">Cambio: <b>${chgTxt(v,ch)}</b> ${sigChip(ch)}${nChg(v,cntB(v,ci,21),cntB(v,ci,25))}</p><p class="note">Haga clic en una UPL del plano o de la tabla para ver su detalle y las fichas de las localidades que la cubren.</p>`;return}
  const u=U[st.sel],c=cell(v,ci,st.sel),ch=change(v,c);
  const lp=x=>x>15?' <span class="lowp">poca precisión</span>':'';
  const locs=u.l.filter(([n,p])=>p>=3).map(([n,p])=>{const k=LOCS.indexOf(n);return k>=0?`<button class="btn" data-loc="${k}" type="button">${LOCNICE[k]} · ${p} %</button>`:`<span class="chip">${n.charAt(0)+n.slice(1).toLowerCase()} · ${p} % (sin ficha)</span>`}).join('');
  el.innerHTML=`<h3><span class="num-b">${unum(u)}</span>${u.n}${u.rural?' (rural)':''}</h3><div class="kv"><span></span><span class="h">2021</span><span class="h">2025</span><span class="h">Valor</span><span class="big">${fmt(v,c.a)}</span><span class="big">${fmt(v,c.b)}</span><span class="h">CV</span><span>${c.a!=null&&c.ca!=null?nf1.format(c.ca)+' %'+lp(c.ca):'–'}</span><span>${c.b!=null&&c.cb!=null?nf1.format(c.cb)+' %'+lp(c.cb):'–'}</span>${nRows(v,cntU(v,ci,st.sel,21),cntU(v,ci,st.sel,25),v.n21?.[st.sel],v.n25?.[st.sel])}</div>
  <p style="margin:10px 0 6px">Cambio: <b>${chgTxt(v,ch)}</b> ${sigChip(ch)}${nChg(v,cntU(v,ci,st.sel,21),cntU(v,ci,st.sel,25))}</p>${hasN(v)?(v.nref?'<p class="note">Los promedios no traen conteos publicados: se muestra el universo de referencia (total de '+unoun(v)+' de la UPL). El promedio puede referirse a un subgrupo de ese total.</p>':'<p class="note">N.º estimado = porcentaje × total de '+unoun(v)+' de la UPL según los cuadros de salida de cada año. Si el CV es alto, el número es igual de impreciso.</p>'):''}
  ${(()=>{const f=$('#showX').checked&&extremes(v,ci).flag.get(st.sel);return f?`<p class="note">Cambio destacado ${f.badge}: ${xTags(v,f.r)||'entre los mayores de la ciudad'}</p>`:''})()}${CAUTION.has(u.code)?'<p class="note">* SDP recomienda precaución con esta UPL en 2021 (baja correspondencia con las UPZ de la muestra).</p>':''}
  <p class="note" style="margin-top:8px">Localidades que cubre (porcentaje del área de la UPL):</p><div class="locs">${locs}</div>`;
  el.querySelectorAll('[data-loc]').forEach(b=>b.addEventListener('click',()=>{setLoc(+b.dataset.loc);$('#fichas').scrollIntoView({behavior:'smooth',block:'start'})}));
}
function selectUpl(i){st.sel=st.sel===i?null:i;render()}
function showTip(e,i){const v=V[st.vi],c=cell(v,st.ci,i),ch=change(v,c),t=$('#tip');
  t.innerHTML=`<b>${unum(U[i])} · ${U[i].n}</b><br>2021: ${fmt(v,c.a)}${c.a!=null&&c.ca>15?' ▨':''}<br>2025: ${fmt(v,c.b)}${c.b!=null&&c.cb>15?' ▨':''}<br>Cambio: ${chgTxt(v,ch)}${ch&&ch.sig!=='nd'?' · '+(ch.sig==='ns'?'no signif.':'signif.'):''}${hasN(v)?`<br><span style="color:var(--muted)">${v.nref?'universo de '+unoun(v):unoun(v)}: ${fmtN(cntU(v,st.ci,i,21))} → ${fmtN(cntU(v,st.ci,i,25))}</span>`:''}`;
  t.hidden=false;const x=Math.min(e.clientX+14,innerWidth-270),y=Math.min(e.clientY+14,innerHeight-110);t.style.left=x+'px';t.style.top=y+'px'}

// ---- números estimados: porcentaje × universo (N) de los cuadros de salida ----
const LABOR=new Set(['n_pet','n_fuerza_trabajo','n_ocupados','td']);
function unoun(v){return v.un?v.un.toLowerCase():(LABOR.has(v.id)?'personas':'casos')}
function hasN(v){return !!(v.nb21||v.nb25)&&$('#showN').checked}
function nlab(v,x){return v.nref?`universo ${fmtNs(x)} ${unoun(v)}`:`≈ ${fmtNs(x)} ${unoun(v)}`}
function cntU(v,ci,i,yr){const c=cell(v,ci,i),p=yr===21?c.a:c.b,N=(yr===21?v.n21:v.n25)?.[i];return p!=null&&N?(v.nref?N:p*N/100):null}
function cntB(v,ci,yr){const p=v.bog[ci][yr===21?0:2],N=yr===21?v.nb21:v.nb25;return p!=null&&N?(v.nref?N:p*N/100):null}
const nfN=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
function fmtN(x){return x==null?'–':nfN.format(Math.round(x))}
function fmtNs(x){if(x==null)return '–';const a=Math.abs(x);return a>=1e6?nf1.format(x/1e6)+' millones':a>=1e4?nf1.format(x/1e3)+' mil':nfN.format(Math.round(x))}
function dN(a,b){return a!=null&&b!=null?b-a:null}
function fmtD(x){return x==null?'–':(x>0?'+':x<0?'−':'')+nfN.format(Math.abs(Math.round(x)))}
function nRows(v,a,b,Na,Nb){if(!hasN(v))return '';const un=unoun(v);if(v.nref)return `<span class="h">Universo ${un}</span><span><b>${fmtN(Na)}</b></span><span><b>${fmtN(Nb)}</b></span>`;return `<span class="h">N.º ${un}</span><span><b>${fmtN(a)}</b></span><span><b>${fmtN(b)}</b></span><span class="h">Total ${un}</span><span>${fmtN(Na)}</span><span>${fmtN(Nb)}</span>`}
function nChg(v,a,b){if(!hasN(v))return '';const d=dN(a,b);return d==null?'':` <span class="note">· ${fmtD(d)} ${unoun(v)}</span>`}

// ---- cambios destacados: mayores aumentos/disminuciones, atípicos y contracorriente ----
function median(a){const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):null}
function extremes(v,ci){
  const out={R:[],up:[],down:[],atip:[],contra:[],flag:new Map(),md:null,sc:null,ok:false};const rural=$('#rural').checked;
  U.forEach((u,i)=>{if(u.rural&&!rural)return;const c=cell(v,ci,i),ch=change(v,c),x=chgVal(v,ch);if(x!=null&&isFinite(x))out.R.push({i,x,ch,lowp:(c.ca>15||c.cb>15)})});
  if(out.R.length<8)return out;out.ok=true;
  const xs=out.R.map(r=>r.x),md=median(xs);let sc=1.4826*median(xs.map(x=>Math.abs(x-md)));
  if(!sc){const m=xs.reduce((s,x)=>s+x,0)/xs.length;sc=Math.sqrt(xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length-1))||0}
  out.md=md;out.sc=sc;const Bv=v.bog[ci],chB=change(v,{a:Bv[0],ca:Bv[1],b:Bv[2],cb:Bv[3]});out.bsig=chB?chB.sig:'nd';
  out.R.forEach(r=>{r.rz=sc?(r.x-md)/sc:0;const real=r.ch.sig!=='ns';
    r.atip=real&&Math.abs(r.rz)>=2;
    r.contra=chB&&((r.ch.sig==='up'&&chB.sig==='down')||(r.ch.sig==='down'&&chB.sig==='up'))});
  out.up=out.R.filter(r=>r.x>0&&r.ch.sig!=='ns').sort((a,b)=>b.x-a.x).slice(0,3);
  out.down=out.R.filter(r=>r.x<0&&r.ch.sig!=='ns').sort((a,b)=>a.x-b.x).slice(0,3);
  out.atip=out.R.filter(r=>r.atip).sort((a,b)=>Math.abs(b.rz)-Math.abs(a.rz));out.contra=out.R.filter(r=>r.contra);
  const put=(r,b)=>{const f=out.flag.get(r.i)||{r,badge:'',atip:r.atip,contra:r.contra};if(b&&!f.badge)f.badge=b;out.flag.set(r.i,f)};
  out.up.forEach((r,k)=>put(r,'▲'+(k+1)));out.down.forEach((r,k)=>put(r,'▼'+(k+1)));out.atip.forEach(r=>put(r,'!'));out.contra.forEach(r=>put(r,'⇄'));
  return out}
function xTags(v,r){const t=[];if(r.atip)t.push(`<span class="xt at">atípico · z ${r.rz>0?'+':''}${nf1.format(r.rz)}</span>`);if(r.contra)t.push('<span class="xt">contra Bogotá</span>');if(r.ch.sig==='nd')t.push('<span class="xt">sin prueba</span>');if(r.lowp)t.push('<span class="xt lp">CV &gt; 15 %</span>');return t.join('')}
function renderX(v,X,show){const el=$('#xpanel');if(!el)return;if(!show){el.hidden=true;return}el.hidden=false;
  if(!X.ok){el.innerHTML='<p class="note">Hay menos de 8 UPL con dato en los dos años: no se calculan cambios destacados.</p>';return}
  const li=(r,b)=>`<li><button type="button" data-xi="${r.i}"><b class="xbg">${b}</b><span class="num-b">${unum(U[r.i])}</span>${U[r.i].n}<strong>${varTxt(v,r.x)}</strong></button>${xTags(v,r)}</li>`;
  const col=(h,L,s)=>`<div><h5>${h}</h5>${L.length?`<ol>${L.map((r,k)=>li(r,s+(k+1))).join('')}</ol>`:'<p class="note">Ninguna UPL con cambio significativo en este sentido.</p>'}</div>`;
  const others=X.atip.filter(r=>!X.up.includes(r)&&!X.down.includes(r)),contra=X.contra.filter(r=>!X.up.includes(r)&&!X.down.includes(r)&&!r.atip);
  el.innerHTML=`<div class="kick"><b>Cambios destacados</b><i>Dónde crece o cae más la variable, y qué UPL se salen del patrón</i></div>
  <div class="xcols">${col('Mayores aumentos',X.up,'▲')}${col('Mayores disminuciones',X.down,'▼')}
  <div><h5>Atípicos y a contracorriente</h5>${others.length||contra.length?`<ul>${others.map(r=>li(r,'!')).join('')}${contra.map(r=>li(r,'⇄')).join('')}</ul>`:'<p class="note">Fuera de las anteriores, ninguna UPL se aparta del patrón.</p>'}</div></div>
  <p class="note">Cambio típico de las UPL (mediana): <b>${varTxt(v,X.md)}</b>; dispersión robusta (MAD × 1,4826): ${varTxt(v,X.sc).replace('+','')}. <b>Atípico</b>: cambio significativo (o sin prueba) que se aleja dos o más dispersiones de la mediana (z robusta ≥ 2), señal de un comportamiento propio de la UPL. <b>⇄ Contra Bogotá</b>: cambio significativo en sentido opuesto al de la ciudad. Solo entran en los rankings cambios significativos o sin prueba; si la cifra tiene CV &gt; 15 %, se advierte.${$('#rural').checked?'':' Se excluyen las UPL rurales (active «Bogotá completa» para incluirlas).'}</p>`;
  el.querySelectorAll('[data-xi]').forEach(b=>b.addEventListener('click',()=>selectUpl(+b.dataset.xi)));
}
// ---- cruce ----
const AX={X:{v:-1,c:0},Y:{v:-1,c:0}};
function measure(v,ci,i,m){const c=cell(v,ci,i);if(m==='a')return c.a;if(m==='b')return c.b;const x=chgVal(v,change(v,c));return x==null||!isFinite(x)?null:x}
function bogMeasure(v,ci,m){const B=v.bog[ci];if(m==='a')return B[0];if(m==='b')return B[2];return chgVal(v,change(v,{a:B[0],ca:B[1],b:B[2],cb:B[3]}))}
function mfmt(v,x,m){return m==='d'?varTxt(v,x):fmt(v,x)}
function fillAx(k){
  const A=AX[k],t=$('#tema'+k).value,q=$('#q'+k).value.trim().toLowerCase();
  const list=V.map((v,i)=>[v,i]).filter(([v])=>(q?(v.d+' '+v.id+' '+v.k21).toLowerCase().includes(q):v.t===t));
  const sel=$('#ind'+k);sel.innerHTML=list.length?list.map(([v,i])=>`<option value="${i}">${v.d.length>110?v.d.slice(0,108)+'…':v.d}</option>`).join(''):'<option disabled>Sin resultados</option>';
  if(!list.length)return;if(!list.some(([v,i])=>i===A.v))A.v=list[0][1];sel.value=A.v;fillCatAx(k);
}
function fillCatAx(k,keep){const A=AX[k],v=V[A.v],sel=$('#cat'+k);sel.innerHTML=v.cats.map((c,i)=>`<option value="${i}">${c}</option>`).join('');if(!keep){const p=v.cats.findIndex(c=>/^s[ií]$/i.test(c));A.c=p>=0?p:0}sel.value=A.c;sel.disabled=v.cats.length<2;renderCross()}
function setAx(k,vi,ci){AX[k].v=vi;$('#tema'+k).value=V[vi].t;$('#q'+k).value='';fillAx(k);AX[k].c=ci;fillCatAx(k,true)}
function initCross(){
  const ts=themes().map(t=>`<option>${t}</option>`).join('');
  ['X','Y'].forEach(k=>{$('#tema'+k).innerHTML=ts;
    $('#tema'+k).addEventListener('change',()=>{$('#q'+k).value='';AX[k].v=-1;fillAx(k)});
    $('#q'+k).addEventListener('input',()=>fillAx(k));
    $('#ind'+k).addEventListener('change',e=>{AX[k].v=+e.target.value;fillCatAx(k)});
    $('#cat'+k).addEventListener('change',e=>{AX[k].c=+e.target.value;renderCross()});
    $('#med'+k).addEventListener('change',renderCross)});
  $('#useTop').addEventListener('click',()=>setAx('X',st.vi,st.ci));
  $('#swapXY').addEventListener('click',()=>{const x={...AX.X},y={...AX.Y},mx=$('#medX').value,my=$('#medY').value;$('#medX').value=my;$('#medY').value=mx;setAx('X',y.v,y.c);setAx('Y',x.v,x.c)});
  const j=V.findIndex(v=>v.id==='n_pobre_ipm');
  setAx('X',st.vi,st.ci);setAx('Y',j>=0?j:0,0);
}
function nice(lo,hi,n){const span=hi-lo||1;const step0=span/n;const mag=Math.pow(10,Math.floor(Math.log10(step0)));const step=[1,2,2.5,5,10].map(s=>s*mag).find(s=>s>=step0);const t=[];for(let x=Math.ceil(lo/step)*step;x<=hi+1e-9;x+=step)t.push(+x.toFixed(10));return t}
function tert(xs){const s=xs.filter(x=>x!=null).sort((a,b)=>a-b);return [s[Math.floor(s.length/3)],s[Math.floor(2*s.length/3)]]}
function cls(x,t){return x==null?null:(x<t[0]?1:x<t[1]?2:3)}
function shortName(n){return n.length>14?n.replace('Usme - Entrenubes','Usme-Entrenubes').replace('Centro Histórico','C. Histórico').replace('Rincón de Suba','Rincón Suba'):n}
function renderCross(){
  if(AX.X.v<0||AX.Y.v<0||!V.length)return;
  const vx=V[AX.X.v],cx=AX.X.c,vy=V[AX.Y.v],cy=AX.Y.c,mX=$('#medX').value,mY=$('#medY').value;
  const P=U.map((u,i)=>({i,u,x:measure(vx,cx,i,mX),y:measure(vy,cy,i,mY)})).filter(p=>p.x!=null&&p.y!=null);
  const bx=bogMeasure(vx,cx,mX),by=bogMeasure(vy,cy,mY);
  const sv=$('#scatter'),W=560,H=400,ml=64,mr=14,mt=14,mb=46;
  if(P.length<3){XS=null;queueExport();sv.innerHTML=`<text x="280" y="200" text-anchor="middle">No hay suficientes UPL con dato en ambos indicadores</text>`;$('#corr').textContent='';$('#quads').innerHTML='';return}
  const xs=P.map(p=>p.x).concat(bx??[]),ys=P.map(p=>p.y).concat(by??[]);
  let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const px=(x1-x0)*.06||1,py=(y1-y0)*.06||1;x0-=px;x1+=px;y0-=py;y1+=py;
  const X=x=>ml+(x-x0)/(x1-x0)*(W-ml-mr),Y=y=>H-mb-(y-y0)/(y1-y0)*(H-mt-mb);
  const tx=nice(x0,x1,5),ty=nice(y0,y1,5);
  const tq=tert(P.map(p=>p.x)),tqy=tert(P.map(p=>p.y));
  let s='';
  tx.forEach(t=>{s+=`<line class="ax" x1="${X(t)}" x2="${X(t)}" y1="${mt}" y2="${H-mb}"/><text x="${X(t)}" y="${H-mb+14}" text-anchor="middle">${mfmt(vx,t,mX)}</text>`});
  ty.forEach(t=>{s+=`<line class="ax" x1="${ml}" x2="${W-mr}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${ml-6}" y="${Y(t)+3}" text-anchor="end">${mfmt(vy,t,mY)}</text>`});
  if(bx!=null)s+=`<line class="ref" x1="${X(bx)}" x2="${X(bx)}" y1="${mt}" y2="${H-mb}"/>`;
  if(by!=null)s+=`<line class="ref" x1="${ml}" x2="${W-mr}" y1="${Y(by)}" y2="${Y(by)}"/>`;
  const ML={a:' (2021)',b:' (2025)',d:' (variación)'};
  s+=`<text x="${(ml+W-mr)/2}" y="${H-8}" text-anchor="middle" style="fill:var(--fg)">X${ML[mX]}: ${vx.cats.length>1?vx.cats[cx]+' · ':''}${vx.d.slice(0,62)}${vx.d.length>62?'…':''}</text>`;
  s+=`<text transform="translate(12 ${(mt+H-mb)/2}) rotate(-90)" text-anchor="middle" style="fill:var(--fg)">Y${ML[mY]}: ${vy.cats.length>1?vy.cats[cy]+' · ':''}${vy.d.slice(0,50)}${vy.d.length>50?'…':''}</text>`;
  P.forEach(p=>{const k=`--b${cls(p.x,tq)}${cls(p.y,tqy)}`;s+=`<circle data-i="${p.i}" cx="${X(p.x)}" cy="${Y(p.y)}" r="6.5" style="fill:var(${k})" class="${st.sel===p.i?'on':''}"><title>${p.u.n}: X ${mfmt(vx,p.x,mX)} · Y ${mfmt(vy,p.y,mY)}</title></circle>`});
  P.forEach(p=>{s+=`<text class="pl" x="${X(p.x)+8}" y="${Y(p.y)+3}">${shortName(p.u.n)}</text>`});
  sv.innerHTML=s;sv.querySelectorAll('circle').forEach(c=>c.addEventListener('click',()=>selectUpl(+c.dataset.i)));
  // correlation
  const n=P.length,mx=P.reduce((a,p)=>a+p.x,0)/n,my=P.reduce((a,p)=>a+p.y,0)/n;
  let sxy=0,sxx=0,syy=0;P.forEach(p=>{sxy+=(p.x-mx)*(p.y-my);sxx+=(p.x-mx)**2;syy+=(p.y-my)**2});const r=sxy/Math.sqrt(sxx*syy);
  const rank=a=>{const o=a.map((x,i)=>[x,i]).sort((p,q)=>p[0]-q[0]);const rk=[];o.forEach(([x,i],k)=>rk[i]=k);return rk};
  const rx=rank(P.map(p=>p.x)),ry=rank(P.map(p=>p.y));let d2=0;rx.forEach((v,i)=>d2+=(v-ry[i])**2);const rho=1-6*d2/(n*(n*n-1));
  const str=Math.abs(r)>=.7?'fuerte':Math.abs(r)>=.4?'moderada':Math.abs(r)>=.2?'débil':'casi nula';
  XS={vx,vy,cx,cy,mX,mY,P,bx,by,tq,tqy,r,rho,n,str,x0,x1,y0,y1,tx,ty};
  $('#corr').textContent=`${n} UPL con dato. Correlación de Pearson r = ${nf2.format(r)} (Spearman ${nf2.format(rho)}): relación ${str}${Math.abs(r)>=.2?(r>0?', directa':', inversa'):''}. Líneas punteadas: valor de Bogotá.`;
  // bivariate map
  const mbv=$('#mbv');
  U.forEach((u,i)=>{const p=P.find(q=>q.i===i);const path=mbv._p[i];path.setAttribute('fill',p?`var(--b${cls(p.x,tq)}${cls(p.y,tqy)})`:'var(--nodata)');path.classList.toggle('on',st.sel===i);mbv._h[i].setAttribute('visibility','hidden');mbv._t[i].setAttribute('visibility',labMode()!=='no'||st.sel===i?'visible':'hidden')});
  let g='<div class="bvgrid">';for(let yy=3;yy>=1;yy--)for(let xx=1;xx<=3;xx++)g+=`<i style="background:var(--b${xx}${yy});width:16px;height:16px;display:block;border-radius:2px"></i>`;g+='</div>';
  $('#bvleg').innerHTML=`${g}<div>Mapa bivariado por terciles.<br>→ más X (rojo) · ↑ más Y (azul)<br>Oscuro: alto en ambos. Gris claro: bajo en ambos.</div>`;
  // quadrants vs Bogotá
  if(bx!=null&&by!=null){
    const Q={hh:[],hl:[],lh:[],ll:[]};P.forEach(p=>{Q[(p.x>=bx?'h':'l')+(p.y>=by?'h':'l')].push(p.u.n)});
    const lab={hh:'X e Y por encima de Bogotá',hl:'X por encima, Y por debajo',lh:'X por debajo, Y por encima',ll:'X e Y por debajo de Bogotá'};
    $('#quads').innerHTML=['hh','hl','lh','ll'].map(k=>`<div class="quad"><b>${lab[k]} (${Q[k].length})</b>${Q[k].join(', ')||'Ninguna'}</div>`).join('');
  }else $('#quads').innerHTML='';
  queueExport();
}
// fichas
function setLoc(k){st.loc=k;$('#loc').value=k;
  const p1=2*k+3,p2=p1+1,pad=n=>String(n).padStart(2,'0');
  $('#pages').innerHTML=k<0?'':`<img src="fichas/p-${pad(p1)}.jpg" alt="Ficha de ${LOCNICE[k]}, página 1" loading="lazy"><img src="fichas/p-${pad(p2)}.jpg" alt="Ficha de ${LOCNICE[k]}, página 2" loading="lazy">`;
  const ups=U.filter(u=>u.l.some(([n,p])=>n===LOCS[k]&&p>=5)).map(u=>u.n);
  $('#locNote').textContent=k<0?'Elija una localidad para ver su ficha y resaltar en los planos las UPL que la cubren.':`${LOCNICE[k]}: resaltadas en naranja en los planos las UPL que la cubren (${ups.join(', ')}). Clic en una página para ampliarla.`;
  bindZoom();render()}
function bindZoom(){$('#pages').querySelectorAll('img').forEach(im=>im.addEventListener('click',()=>{$('#lbImg').src=im.src;$('#lb').hidden=false}))}
// init
function init(){
  buildMap($('#m21'),21);buildMap($('#m25'),25);buildMap($('#mvar'),'v');buildMap($('#mbv'),'b');initMobile();initPal();setView();initCross();initExport();
  const ts=themes();$('#tema').innerHTML=ts.map(t=>`<option>${t}</option>`).join('');
  $('#loc').innerHTML='<option value="-1">Elegir localidad…</option>'+LOCNICE.map((n,i)=>`<option value="${i}">${i+1}. ${n}</option>`).join('');
  const start=V.findIndex(v=>v.id==='n_pobre_monetario');st.vi=start>=0?start:0;$('#tema').value=V[st.vi].t;fillInd();
  $('#tema').addEventListener('change',()=>{$('#q').value='';st.vi=-1;fillInd()});
  $('#q').addEventListener('input',()=>fillInd());
  $('#ind').addEventListener('change',e=>{st.vi=+e.target.value;fillCat()});
  $('#cat').addEventListener('change',e=>{st.ci=+e.target.value;render()});
  ['#hatch','#labels','#dimns','#showN','#showX'].forEach(s=>$(s).addEventListener('change',render));
  $('#rural').addEventListener('change',()=>{setView();render()});
  $('#tbl thead').addEventListener('click',e=>{const k=e.target.dataset.k;if(!k)return;if(st.sort===k)st.dir*=-1;else{st.sort=k;st.dir=(k==='name'||k==='num')?1:-1}renderTable()});
  $('#tbl tbody').addEventListener('click',e=>{const tr=e.target.closest('tr');if(tr)selectUpl(+tr.dataset.i)});
  $('#loc').addEventListener('change',e=>setLoc(+e.target.value));
  $('#resumen').addEventListener('click',()=>{$('#pages').innerHTML='<img src="fichas/p-01.jpg" alt="Ranking de las 19 localidades"><img src="fichas/p-02.jpg" alt="Cómo leer las fichas">';$('#locNote').textContent='Ranking de las 19 localidades urbanas y guía de lectura de las fichas. Clic para ampliar.';bindZoom()});
  $('#goFichas').addEventListener('click',()=>$('#fichas').scrollIntoView({behavior:'smooth'}));
  $('#lbClose').addEventListener('click',()=>$('#lb').hidden=true);$('#lb').addEventListener('click',e=>{if(e.target.id==='lb')$('#lb').hidden=true});
  addEventListener('keydown',e=>{if(e.key==='Escape')$('#lb').hidden=true});
}
// ---------- export: self-explanatory PNG cards for X threads (canvas, always light palette) ----------
const LIGHT={'--bg':'#f7f4ee','--soft':'#efe9de','--fg':'#26265e','--ink':'#2b2b3a','--muted':'#6c6a78','--line':'#ddd6c9','--coral':'#e8594a','--navy':'#2a2a6e','--nodata':'#e4ded3','--hatch':'#5d5a6e','--sky':'#1e9ad6',
  '--d1':'#24589c','--d2':'#8fbde3','--d3':'#efe9de','--d4':'#f1a089','--d5':'#c9372c','--s1':'#fcebc4','--s2':'#f8cb78','--s3':'#f29a2e','--s4':'#d4652a','--s5':'#8f3d1d',
  '--b11':'#e9e4da','--b21':'#efb3a2','--b31':'#d65a48','--b12':'#a9cfe6','--b22':'#b39aa5','--b32':'#9c4d55','--b13':'#3f93c8','--b23':'#4f6f96','--b33':'#3b3563'};
const LIGHT_BASE={...LIGHT};
const DARK_BASE={...LIGHT,'--bg':'#16172c','--soft':'#24264a','--fg':'#ecebff','--ink':'#e4e2ee','--muted':'#a3a1b8','--line':'#363863','--coral':'#ff7f6e','--navy':'#c9c8ff','--nodata':'#2a2c4d','--hatch':'#c3c1d6','--sky':'#5cc0f2',
  '--d1':'#86bbf2','--d2':'#3e6aa0','--d3':'#34365a','--d4':'#a9493c','--d5':'#ff8a77','--s1':'#3b2f2a','--s2':'#7a4a23','--s3':'#c06f25','--s4':'#f29a2e','--s5':'#fcd48a',
  '--b11':'#34365a','--b21':'#8a4a45','--b31':'#e0705e','--b12':'#35608a','--b22':'#7a6680','--b32':'#c46d72','--b13':'#4fa6dc','--b23':'#8b9bd0','--b33':'#e7e3ff'};
function setExportTheme(){const dark=$('#expBg')&&$('#expBg').value==='dark';Object.assign(LIGHT,dark?DARK_BASE:LIGHT_BASE);
  const sc=PAL_S[$('#palS').value]?.c,dc=PAL_D[$('#palD').value]?.c;if(sc)SW.forEach((k,i)=>LIGHT[k]=sc[i]);if(dc)DW.forEach((k,i)=>{if(!(dark&&i===2))LIGHT[k]=dc[i]});hatchPat=null}
const C=s=>{const m=/var\((--[\w-]+)\)/.exec(s);return m?LIGHT[m[1]]:(LIGHT[s]||s)};
const FMT={'169':[1600,900],'45':[1080,1350],'11':[1080,1080],'916':[1080,1920]};
const FD='"Oswald","Arial Narrow",sans-serif',FB='"Barlow",system-ui,sans-serif';
let expTimer=null,hatchPat=null;
function queueExport(){if($('#exp')&&!$('#exp').hidden){clearTimeout(expTimer);expTimer=setTimeout(drawExport,120)}}
function wrap(ctx,t,w){const out=[];String(t).split('\n').forEach(par=>{let line='';par.split(' ').forEach(wd=>{const tt=line?line+' '+wd:wd;if(ctx.measureText(tt).width>w&&line){out.push(line);line=wd}else line=tt});out.push(line)});return out}
function txt(ctx,t,x,y,font,color,align){ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align||'left';ctx.fillText(t,x,y)}
function para(ctx,t,x,y,w,font,color,lh,maxL){ctx.font=font;ctx.fillStyle=color;ctx.textAlign='left';let L=wrap(ctx,t,w);if(maxL&&L.length>maxL){L=L.slice(0,maxL);L[maxL-1]=L[maxL-1].replace(/\s*\S*$/,'')+'…'}L.forEach((l,k)=>ctx.fillText(l,x,y+k*lh));return y+L.length*lh}
function getHatch(ctx){if(hatchPat)return hatchPat;const c=document.createElement('canvas');c.width=c.height=9;const g=c.getContext('2d');g.strokeStyle=LIGHT['--hatch'];g.globalAlpha=.6;g.lineWidth=2;g.beginPath();g.moveTo(-1,10);g.lineTo(10,-1);g.moveTo(-1,1);g.lineTo(1,-1);g.moveTo(8,10);g.lineTo(10,8);g.stroke();hatchPat=ctx.createPattern(c,'repeat');return hatchPat}
// draw the UPL map into box [bx,by,bw,bh]; fill(i)->{color,alpha,hatch}
function drawMapC(ctx,box,fill,s,align,ov){
  const bb=$('#rural').checked?BB_ALL:BB_URB;const pad=(bb[2]-bb[0])*.008;const vw=bb[2]-bb[0]+2*pad,vh=bb[3]-bb[1]+2*pad;
  const k=Math.min(box[2]/vw,box[3]/vh),ox=box[0]+(box[2]-vw*k)*(align==='end'?.82:.5)-(bb[0]-pad)*k,oy=box[1]+(box[3]-vh*k)/2-(bb[1]-pad)*k;
  ctx.save();ctx.beginPath();ctx.rect(box[0],box[1],box[2],box[3]);ctx.clip();
  const P2=U.map(u=>{if(!u._p2)u._p2=new Path2D(u.d);return u._p2});
  const T=()=>ctx.setTransform(k*devK,0,0,k*devK,ox*devK,oy*devK);
  U.forEach((u,i)=>{const f=fill(i);ctx.save();T();ctx.fillStyle=LIGHT['--bg'];ctx.fill(P2[i]);ctx.globalAlpha=f.alpha??1;ctx.fillStyle=C(f.color);ctx.fill(P2[i]);ctx.globalAlpha=1;
    if(f.hatch){ctx.setTransform(devK,0,0,devK,0,0);ctx.save();T();ctx.clip(P2[i]);ctx.setTransform(devK,0,0,devK,0,0);ctx.fillStyle=getHatch(ctx);ctx.fillRect(box[0],box[1],box[2],box[3]);ctx.restore()}
    ctx.restore()});
  ctx.save();T();ctx.lineJoin='round';U.forEach((u,i)=>{ctx.strokeStyle=LIGHT['--bg'];ctx.lineWidth=1.3/k;ctx.stroke(P2[i])});
  if(ov)ov.forEach((f,i)=>{ctx.strokeStyle=LIGHT['--fg'];ctx.lineWidth=(f.atip?3.4:2.6)/k;ctx.setLineDash(f.contra?[5/k,4/k]:[]);ctx.stroke(P2[i])});ctx.setLineDash([]);
  if(st.sel!=null){ctx.strokeStyle=LIGHT['--fg'];ctx.lineWidth=3.2/k;ctx.stroke(P2[st.sel])}ctx.restore();
  const lm=labMode();
  U.forEach((u,i)=>{if(lm==='no'&&st.sel!==i)return;const x=ox+u.c[0]*k,y=oy+u.c[1]*k;
    if(lm==='num'){const r=Math.max(8,10*s);ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=LIGHT['--navy'];ctx.fill();txt(ctx,String(unum(u)),x,y+r*.42,`600 ${Math.round(r*1.15)}px ${FD}`,LIGHT['--bg'],'center')}
    else{ctx.font=`600 ${Math.round(Math.max(9,10.5*s*Math.min(1.25,k*vw/430)))}px ${FB}`;ctx.textAlign='center';ctx.lineWidth=3*s;ctx.strokeStyle=LIGHT['--bg'];ctx.lineJoin='round';ctx.strokeText(u.n,x,y);ctx.fillStyle=LIGHT['--fg'];ctx.fillText(u.n,x,y)}});
  if(ov){// marcas del ranking escaladas al tamaño del mapa; se ubican donde menos tapan nombres u otras marcas
    const lf=Math.max(9,10.5*s*Math.min(1.25,k*vw/430)),fs=Math.round(lf*.95),bh=fs+4*Math.max(.7,lf/12);
    ctx.font=`600 ${Math.round(lf)}px ${FB}`;
    const lab=U.map((u,i)=>{const x=ox+u.c[0]*k,y=oy+u.c[1]*k;if(lm==='no'&&st.sel!==i)return null;if(lm==='num'){const r=Math.max(8,10*s);return [x-r,y-r,x+r,y+r]}const w=ctx.measureText(u.n).width;return [x-w/2,y-lf*.8,x+w/2,y+lf*.25]});
    const ovl=(r,q)=>q?Math.max(0,Math.min(r[2],q[2])-Math.max(r[0],q[0]))*Math.max(0,Math.min(r[3],q[3])-Math.max(r[1],q[1])):0;
    ctx.font=`700 ${fs}px ${FB}`;ctx.textAlign='center';const placed=[];
    ov.forEach((f,i)=>{if(!f.badge)return;const u=U[i],cx=ox+u.c[0]*k,cy=oy+u.c[1]*k,bw=ctx.measureText(f.badge).width+fs*.75,L=lab[i]||[cx,cy,cx,cy];
      const my=(L[1]+L[3])/2;
      const cands=[[cx,L[1]-bh/2-1],[L[0]-bw/2-2,my],[L[2]+bw/2+2,my],[cx,L[3]+bh/2+1],[L[0]-bw/2,L[1]-bh/2],[L[2]+bw/2,L[1]-bh/2],[L[0]-bw/2,L[3]+bh/2],[L[2]+bw/2,L[3]+bh/2]];
      let best=null;cands.forEach(([x1,y1],n)=>{const r=[x1-bw/2,y1-bh/2,x1+bw/2,y1+bh/2];const sc=lab.reduce((t,q,m)=>t+(m===i?0:ovl(r,q)),0)+placed.reduce((t,q)=>t+3*ovl(r,q),0)+n*.5;if(!best||sc<best[0])best=[sc,x1,y1]});
      const [,x,y]=best;placed.push([x-bw/2-1,y-bh/2-1,x+bw/2+1,y+bh/2+1]);
      ctx.beginPath();ctx.roundRect?ctx.roundRect(x-bw/2,y-bh/2,bw,bh,bh/2):ctx.rect(x-bw/2,y-bh/2,bw,bh);ctx.fillStyle=LIGHT['--fg'];ctx.fill();ctx.lineWidth=Math.max(1,lf/9);ctx.strokeStyle=LIGHT['--bg'];ctx.stroke();
      ctx.fillStyle=LIGHT['--bg'];ctx.textBaseline='middle';ctx.fillText(f.badge,x,y+.5);ctx.textBaseline='alphabetic'})}
  ctx.restore();
}
let devK=1;
function legendRow(ctx,groups,x,y,w,s,dry){// groups: [[{color,label,hatch}]] — each group on exactly one line, shrunk to fit
  const lh=26*s;if(dry)return groups.length*lh;
  groups.forEach((items,gi)=>{
    const meas=f=>{ctx.font=`500 ${Math.round(14*s*f)}px ${FB}`;return items.reduce((t,it,k)=>t+(it.color||it.hatch?(22+7)*s*f:0)+ctx.measureText(it.label).width+(k<items.length-1?(it.color||it.hatch?14:8)*s*f:0),0)};
    let f=1;const w0=meas(1);if(w0>w)f=Math.max(.6,w/w0*.99);
    const sw=22*s*f,font=`500 ${Math.round(14*s*f)}px ${FB}`;let cx=x;const cy=y+gi*lh;ctx.font=font;
    items.forEach((it,k)=>{const sq=it.color||it.hatch;
      if(it.color){ctx.fillStyle=C(it.color);ctx.fillRect(cx,cy-12*s*f,sw,14*s*f)}
      if(it.hatch){ctx.fillStyle=LIGHT['--bg'];ctx.fillRect(cx,cy-12*s*f,sw,14*s*f);ctx.fillStyle=getHatch(ctx);ctx.fillRect(cx,cy-12*s*f,sw,14*s*f)}
      const tx=cx+(sq?sw+7*s*f:0);txt(ctx,it.label,tx,cy,it.head?`700 ${Math.round(14*s*f)}px ${FB}`:font,it.head?LIGHT['--fg']:LIGHT['--ink']);ctx.font=it.head?`700 ${Math.round(14*s*f)}px ${FB}`:font;cx=tx+ctx.measureText(it.label).width+(sq?14:8)*s*f;ctx.font=font});
  });
  return y+groups.length*lh;
}
function seqLegend(v){const L=[];if(breaks.b){const e=[breaks.min,...breaks.b,breaks.max],n=breaks.b.length+1;for(let k=0;k<n;k++){const idx=Math.round(k*(4/Math.max(1,n-1)));L.push({color:`var(${SW[idx]})`,label:`${fmt(v,e[k])} – ${fmt(v,e[k+1])}`})}}
  L.push({color:'var(--nodata)',label:'Sin dato'});if($('#hatch').checked)L.push({hatch:1,label:'CV > 15 %'});return L}
function varLegend(v){const vb=vbreak,lab=[`≤ ${varTxt(v,-vb/2)}`,`${varTxt(v,-vb/2)} a ${varTxt(v,-vb/10)}`,`± ${varTxt(v,vb/10).replace('+','')}`,`${varTxt(v,vb/10)} a ${varTxt(v,vb/2)}`,`≥ ${varTxt(v,vb/2)}`];return DW.map((d,k)=>({color:`var(${d})`,label:lab[k]}))}
function unitTxt(v,ci){return v.u==='%'?`Porcentaje · categoría: ${v.cats[ci]}`:isMoney(v)?'Promedio en pesos corrientes':'Promedio'}
function sigCounts(v,ci){const c={up:0,down:0,ns:0,nd:0};U.forEach((u,i)=>{const ch=change(v,cell(v,ci,i));if(ch)c[ch.sig]++});return c}
function drawExport(){
  const cv=$('#expCanvas');if(!cv||!V.length)return;const mode=$('#expMode').value,[W,H]=FMT[$('#expFmt').value];
  setExportTheme();devK=2;cv.width=W*devK;cv.height=H*devK;const ctx=cv.getContext('2d');ctx.setTransform(devK,0,0,devK,0,0);
  const story=H/W>1.6,SAT=story?250:0,SAB=story?320:0;// historias: franjas seguras arriba y abajo (interfaz de Instagram)
  const s=story?1.12:Math.sqrt(W*H)/1100,M=Math.round(54*s),iw=W-2*M;const wide=W/H>1.3;
  ctx.fillStyle=LIGHT['--bg'];ctx.fillRect(0,0,W,H);
  const v=V[st.vi],ci=st.ci,B=v.bog[ci];const cross=mode==='sc'||mode==='bv';
  // running head
  let y=SAT+M*.75;txt(ctx,'Encuesta Multipropósito · Bogotá por UPL',M,y,`italic 400 ${Math.round(14*s)}px ${FB}`,LIGHT['--muted']);txt(ctx,'2021 | 2025',W-M,y,`400 ${Math.round(14*s)}px ${FB}`,LIGHT['--muted'],'right');
  y+=9*s;ctx.fillStyle=LIGHT['--coral'];ctx.fillRect(M,y,iw,1.2*s);y+=26*s;
  // kicker + title
  if(!cross){
    const kk=v.t.toUpperCase();txt(ctx,kk,M,y,`700 ${Math.round(15*s)}px ${FB}`,LIGHT['--coral']);ctx.font=`700 ${Math.round(15*s)}px ${FB}`;
    txt(ctx,'  ·  '+unitTxt(v,ci),M+ctx.measureText(kk).width,y,`italic 400 ${Math.round(15*s)}px ${FB}`,LIGHT['--coral']);
    y=para(ctx,v.d,M,y+36*s,iw,`500 ${Math.round(34*s)}px ${FD}`,LIGHT['--fg'],39*s,2)-26*s;
  }else{
    if(!XS){txt(ctx,'No hay suficientes UPL con dato en ambos indicadores.',M,y+40*s,`500 ${Math.round(24*s)}px ${FB}`,LIGHT['--ink']);return finishExport()}
    txt(ctx,'CRUCE DE INDICADORES POR UPL',M,y,`700 ${Math.round(15*s)}px ${FB}`,LIGHT['--coral']);y+=20*s;
    txt(ctx,mode==='bv'?'Mapa bivariado por terciles':'Cada punto es una UPL; líneas punteadas: Bogotá',M,y,`italic 400 ${Math.round(15*s)}px ${FB}`,LIGHT['--coral']);y+=40*s;
    const ML={a:'2021',b:'2025',d:'variación 2021–2025'};
    const ax=(k,vv,c,m)=>`${k} (${ML[m]}): ${vv.cats.length>1?vv.cats[c]+' · ':''}${vv.d}`;
    y=para(ctx,ax('X',XS.vx,XS.cx,XS.mX),M,y,iw,`500 ${Math.round(26*s)}px ${FD}`,LIGHT['--fg'],31*s,2);
    y=para(ctx,ax('Y',XS.vy,XS.cy,XS.mY),M,y+2*s,iw,`500 ${Math.round(26*s)}px ${FD}`,LIGHT['--fg'],31*s,2)+2*s;
  }
  // footer (measure first, draw last)
  const foot=footText(mode,v);ctx.font=`italic 400 ${Math.round(12*s)}px ${FB}`;const fl=wrap(ctx,foot,iw);const fh=fl.length*15*s+10*s;
  const yEnd=H-M*.6-fh-SAB;
  // body
  const vP=mode==='pl'?['a','b']:mode==='tr'?['a','b','d']:['d'];const groups=[];
  if(!cross){if(vP.includes('a'))groups.push([{head:1,label:'2021 y 2025 (escala común):'},...seqLegend(v)]);
    if(vP.includes('d'))groups.push([{head:1,label:(isMoney(v)?'Variación % nominal:':v.u==='%'?'Variación en puntos porcentuales:':'Diferencia:')},...varLegend(v)]);
    if(extremes(v,ci).ok)groups.push([{head:1,label:'Cambios destacados:'},{label:'▲1–3 mayores aumentos'},{label:'▼1–3 mayores disminuciones'},{label:'! atípico (z robusta ≥ 2)'},{label:'⇄ en sentido contrario a Bogotá (trazo discontinuo)'}]);}
  const legH=cross?52*s:legendRow(ctx,groups,M,0,iw,s,true)+8*s;
  const rkBelow=mode==='pl'||mode==='tr'||(mode==='va'&&!wide&&!story),rkH=rkBelow?drawRank(ctx,v,ci,M,0,iw,s,true)+10*s:0;
  const top=y+14*s,bot=yEnd-legH-rkH;
  if(mode==='pl'||mode==='tr'||mode==='va'){
    const panels=mode==='pl'?['a','b']:mode==='tr'?['a','b','d']:['d'];
    const stacked=!wide&&mode==='tr',vstack=story&&mode==='pl',vaS=story&&mode==='va';
    const n=panels.length,gap=26*s;let pw=(iw-gap*(n-1))/n;const head=78*s;
    if(mode==='va'&&wide)pw=iw*.6;
    panels.forEach((p,k)=>{
      let px=M+k*(pw+gap),py=top,ph=bot-top;
      if(vstack){px=M;pw=iw;ph=(bot-top-gap)/2;py=top+k*(ph+gap)}
      if(vaS)ph=(bot-top)*.64;
      if(stacked){// 4:5 with three: 2 on top row, var below wide
        if(p==='d'){px=M;py=top+(bot-top)/2+6*s;pw=iw;ph=(bot-top)/2-6*s}else{const w2=(iw-gap)/2;px=M+k*(w2+gap);pw=w2;ph=(bot-top)/2-6*s}}
      ctx.fillStyle=p==='d'?LIGHT['--fg']:LIGHT['--coral'];ctx.fillRect(px,py,pw,1.2*s);
      let big,sub;if(p==='d'){const chB=change(v,{a:B[0],ca:B[1],b:B[2],cb:B[3]});big=varTxt(v,chgVal(v,chB));sub='Bogotá'+(chB&&chB.sig!=='nd'?(chB.sig==='ns'?' · sin cambio significativo':' · cambio significativo'):'')}
      else{const x=p==='a'?B[0]:B[2],c=p==='a'?B[1]:B[3];big=fmt(v,x);sub='Bogotá'+(c?` · CV ${nf1.format(c)} %`:'')+(hasN(v)&&cntB(v,ci,p==='a'?21:25)!=null?` · ${nlab(v,cntB(v,ci,p==='a'?21:25))}`:'')}
      const fs=Math.round((n===3&&!stacked?38:46)*s);
      const hatch=$('#hatch').checked,dim=$('#dimns').checked;
      drawMapC(ctx,[px,py+8*s,pw,ph-8*s],i=>{const c=cell(v,ci,i);if(p==='d'){const ch=change(v,c);return {color:varColor(chgVal(v,ch)),alpha:dim&&ch&&ch.sig==='ns'?.35:1}}
        const x=p==='a'?c.a:c.b,cvv=p==='a'?c.ca:c.cb;return {color:colorOf(x),hatch:hatch&&x!=null&&cvv>15}},s,'end',extremes(v,ci).flag);
      // header drawn over the empty upper-left corner of the panel, with a paper halo
      const halo=(t,x,yy,font,col)=>{ctx.font=font;ctx.textAlign='left';ctx.lineJoin='round';ctx.lineWidth=7*s;ctx.strokeStyle=LIGHT['--bg'];ctx.strokeText(t,x,yy);ctx.fillStyle=col;ctx.fillText(t,x,yy)};
      halo(p==='a'?'2021':p==='b'?'2025':'VARIACIÓN 2021–2025',px,py+28*s,`700 ${Math.round(15*s)}px ${FB}`,p==='d'?LIGHT['--fg']:LIGHT['--coral']);
      halo(big,px,py+28*s+fs*1.02,`600 ${fs}px ${FD}`,LIGHT['--fg']);
      halo(sub,px,py+28*s+fs*1.02+20*s,`italic 400 ${Math.round(14*s)}px ${FB}`,LIGHT['--muted']);
    });
    if(vaS){// historias: cifras y rankings debajo del plano
      const sc=sigCounts(v,ci);let yy=top+(bot-top)*.64+30*s;const cw=iw/3;
      [[sc.up,'con aumento significativo','--d5'],[sc.down,'con disminución significativa','--d1'],[sc.ns,'sin cambio significativo','--muted']].forEach(([nn,l,c],k)=>{
        txt(ctx,String(nn),M+k*cw,yy+54*s,`600 ${Math.round(60*s)}px ${FD}`,LIGHT[c]);para(ctx,'UPL '+l,M+k*cw,yy+80*s,cw-16*s,`500 ${Math.round(15*s)}px ${FB}`,LIGHT['--ink'],18*s,2)});
      yy+=140*s;drawRank(ctx,v,ci,M,yy,iw,s,false,bot);
    }
    if(mode==='va'&&wide){// side stats
      const sx=M+pw+40*s,sw2=iw-pw-40*s;const sc=sigCounts(v,ci);let yy=top+10*s;
      [[sc.up,'UPL con aumento significativo','--d5'],[sc.down,'UPL con disminución significativa','--d1'],[sc.ns,'UPL sin cambio significativo','--muted']].forEach(([nn,l,c])=>{
        txt(ctx,String(nn),sx,yy+58*s,`600 ${Math.round(64*s)}px ${FD}`,LIGHT[c]);txt(ctx,l,sx,yy+82*s,`500 ${Math.round(16*s)}px ${FB}`,LIGHT['--ink']);yy+=118*s});
      if(sc.nd)txt(ctx,`${sc.nd} sin prueba (falta CV)`,sx,yy+10*s,`italic 400 ${Math.round(14*s)}px ${FB}`,LIGHT['--muted']);
      drawRank(ctx,v,ci,sx,yy+(sc.nd?34:16)*s,sw2,s,false,bot+legH);
    }
    legendRow(ctx,groups,M,bot+20*s,iw,s);
    if(rkBelow)drawRank(ctx,v,ci,M,bot+legH+16*s,iw,s,false);
  }else if(mode==='sc'){
    drawScatterC(ctx,[M,top,iw,bot-top-8*s],s);
    para(ctx,`${XS.n} UPL. Correlación de Pearson r = ${nf2.format(XS.r)} (Spearman ${nf2.format(XS.rho)}): relación ${XS.str}${Math.abs(XS.r)>=.2?(XS.r>0?', directa':', inversa'):''}. Asociación entre territorios, no entre hogares.`,M,bot+18*s,iw,`500 ${Math.round(15*s)}px ${FB}`,LIGHT['--ink'],19*s,2);
  }else if(mode==='bv'){
    const mw=wide?iw*.58:iw,mh=wide?bot-top+legH:bot-top-120*s;
    drawMapC(ctx,[M,top,mw,mh],i=>{const p=XS.P.find(q=>q.i===i);return {color:p?`var(--b${cls(p.x,XS.tq)}${cls(p.y,XS.tqy)})`:'var(--nodata)'}},s);
    const lx=wide?M+mw+40*s:M,ly=wide?top+20*s:top+mh+20*s,cs=30*s;
    for(let yy=3;yy>=1;yy--)for(let xx=1;xx<=3;xx++){ctx.fillStyle=LIGHT[`--b${xx}${yy}`];ctx.fillRect(lx+(xx-1)*(cs+3*s)+28*s,ly+(3-yy)*(cs+3*s),cs,cs)}
    txt(ctx,'X →',lx+28*s+1.5*cs,ly+3*(cs+3*s)+18*s,`600 ${Math.round(14*s)}px ${FB}`,LIGHT['--ink'],'center');
    ctx.save();ctx.translate(lx+16*s,ly+1.5*cs);ctx.rotate(-Math.PI/2);txt(ctx,'Y →',0,0,`600 ${Math.round(14*s)}px ${FB}`,LIGHT['--ink'],'center');ctx.restore();
    const tx0=wide?lx:lx+28*s+3*(cs+3*s)+24*s,ty0=wide?ly+3*(cs+3*s)+56*s:ly+14*s,tw=wide?iw-mw-40*s:iw-(tx0-M);
    para(ctx,`Terciles de las UPL en cada indicador. Rojo intenso: X alto, Y bajo. Azul intenso: Y alto, X bajo. Oscuro: alto en ambos. Claro: bajo en ambos.\nr de Pearson = ${nf2.format(XS.r)} (${XS.n} UPL).`,tx0,ty0,tw,`500 ${Math.round(15*s)}px ${FB}`,LIGHT['--ink'],20*s,8);
  }
  // footer
  ctx.fillStyle=LIGHT['--coral'];ctx.fillRect(M,yEnd,iw,1*s);fl.forEach((l,k)=>txt(ctx,l,M,yEnd+18*s+k*15*s,`italic 400 ${Math.round(12*s)}px ${FB}`,LIGHT['--muted']));
  finishExport();
}
// ranking de variaciones para las imágenes exportadas; devuelve la altura usada
function drawRank(ctx,v,ci,x,y,w,s,dry,maxY){
  const X=extremes(v,ci);const lh=20*s,f=`500 ${Math.round(14.5*s)}px ${FB}`,fb=`600 ${Math.round(14.5*s)}px ${FB}`;
  if(!X.ok){if(!dry)txt(ctx,'Ranking de variaciones: menos de 8 UPL con dato en ambos años.',x,y+14*s,`italic 400 ${Math.round(13*s)}px ${FB}`,LIGHT['--muted']);return 22*s}
  const two=w>=600*s,cw=two?(w-30*s)/2:w,cols=[['Mayores aumentos',X.up,'▲'],['Mayores disminuciones',X.down,'▼']];
  const colH=k=>22*s+Math.max(1,cols[k][1].length)*lh;
  const extra=[...X.atip.filter(r=>!X.up.includes(r)&&!X.down.includes(r)).map(r=>`! ${U[r.i].n} ${varTxt(v,r.x)} (z ${r.rz>0?'+':''}${nf1.format(r.rz)})`),...X.contra.filter(r=>!X.up.includes(r)&&!X.down.includes(r)&&!r.atip).map(r=>`⇄ ${U[r.i].n} ${varTxt(v,r.x)}`)];
  const atTop=[...X.up,...X.down].filter(r=>r.atip||r.contra).length;
  const note=(extra.length?'Otras atípicas o a contracorriente: '+extra.join(' · ')+'. ':'')+(atTop||extra.length?'':'Ninguna UPL atípica frente a la mediana de cambio ('+varTxt(v,X.md)+'). ')+'! atípico (z robusta ≥ 2) · ⇄ contra Bogotá · ▨ CV > 15 %.';
  ctx.font=`italic 400 ${Math.round(13*s)}px ${FB}`;const nl=wrap(ctx,note,w).slice(0,3);
  const head=24*s,body=two?Math.max(colH(0),colH(1)):colH(0)+colH(1)+6*s,H=head+body+nl.length*17*s+6*s;
  if(dry)return H;
  ctx.fillStyle=LIGHT['--fg'];ctx.fillRect(x,y,w,1*s);
  txt(ctx,'RANKING DE VARIACIONES',x,y+18*s,`700 ${Math.round(13.5*s)}px ${FB}`,LIGHT['--fg']);ctx.font=`700 ${Math.round(13.5*s)}px ${FB}`;
  txt(ctx,'  ·  solo cambios significativos o sin prueba',x+ctx.measureText('RANKING DE VARIACIONES').width,y+18*s,`italic 400 ${Math.round(13*s)}px ${FB}`,LIGHT['--muted']);
  let yy=y+head;
  cols.forEach(([h,Lr,b],k)=>{const sx=two?x+k*(cw+30*s):x;let y2=two?yy:yy+(k?colH(0)+6*s:0);
    txt(ctx,h.toUpperCase(),sx,y2+12*s,`700 ${Math.round(12.5*s)}px ${FB}`,LIGHT['--coral']);y2+=22*s+10*s;
    if(!Lr.length)txt(ctx,'Ninguna UPL con cambio significativo',sx,y2,`italic 400 ${Math.round(14*s)}px ${FB}`,LIGHT['--muted']);
    Lr.forEach((r,j)=>{if(maxY&&y2>maxY)return;const tg=(r.atip?' !':'')+(r.contra?' ⇄':'')+(r.lowp?' ▨':'');txt(ctx,`${b}${j+1}  ${U[r.i].n}`,sx,y2,f,LIGHT['--ink']);txt(ctx,varTxt(v,r.x)+tg,sx+cw,y2,fb,LIGHT['--fg'],'right');y2+=lh})});
  yy+=body+12*s;nl.forEach((l,k)=>txt(ctx,l,x,yy+k*17*s,`italic 400 ${Math.round(13*s)}px ${FB}`,LIGHT['--muted']));
  return H}
function drawScatterC(ctx,box,s){
  const [bx0,by0,bw,bh]=box,ml=70*s,mb=40*s,mt=6*s,mr=10*s;const {x0,x1,y0,y1,tx,ty,P,vx,vy,mX,mY}=XS;
  const X=x=>bx0+ml+(x-x0)/(x1-x0)*(bw-ml-mr),Y=y=>by0+bh-mb-(y-y0)/(y1-y0)*(bh-mt-mb);
  ctx.lineWidth=1;ctx.strokeStyle=LIGHT['--line'];
  tx.forEach(t=>{ctx.beginPath();ctx.moveTo(X(t),by0+mt);ctx.lineTo(X(t),by0+bh-mb);ctx.stroke();txt(ctx,mfmt(vx,t,mX),X(t),by0+bh-mb+20*s,`400 ${Math.round(13*s)}px ${FB}`,LIGHT['--muted'],'center')});
  ty.forEach(t=>{ctx.beginPath();ctx.moveTo(bx0+ml,Y(t));ctx.lineTo(bx0+bw-mr,Y(t));ctx.stroke();txt(ctx,mfmt(vy,t,mY),bx0+ml-8*s,Y(t)+4*s,`400 ${Math.round(13*s)}px ${FB}`,LIGHT['--muted'],'right')});
  txt(ctx,'Eje X →',bx0+bw-mr,by0+bh-6*s,`600 ${Math.round(13*s)}px ${FB}`,LIGHT['--ink'],'right');
  ctx.save();ctx.translate(bx0+14*s,by0+mt);ctx.rotate(-Math.PI/2);txt(ctx,'← Eje Y',0,0,`600 ${Math.round(13*s)}px ${FB}`,LIGHT['--ink'],'right');ctx.restore();
  ctx.setLineDash([5*s,4*s]);ctx.strokeStyle=LIGHT['--coral'];ctx.lineWidth=1.4*s;
  if(XS.bx!=null){ctx.beginPath();ctx.moveTo(X(XS.bx),by0+mt);ctx.lineTo(X(XS.bx),by0+bh-mb);ctx.stroke()}
  if(XS.by!=null){ctx.beginPath();ctx.moveTo(bx0+ml,Y(XS.by));ctx.lineTo(bx0+bw-mr,Y(XS.by));ctx.stroke()}
  ctx.setLineDash([]);
  P.forEach(p=>{ctx.beginPath();ctx.arc(X(p.x),Y(p.y),8*s,0,7);ctx.fillStyle=LIGHT[`--b${cls(p.x,XS.tq)}${cls(p.y,XS.tqy)}`];ctx.fill();ctx.lineWidth=1.5*s;ctx.strokeStyle=st.sel===p.i?LIGHT['--fg']:LIGHT['--bg'];ctx.stroke()});
  ctx.font=`600 ${Math.round(12.5*s)}px ${FB}`;ctx.textAlign='left';ctx.lineJoin='round';
  // greedy label placement: outliers first, right then left; skip labels that would collide
  const mx=P.reduce((q,p)=>q+X(p.x),0)/P.length,my=P.reduce((q,p)=>q+Y(p.y),0)/P.length;const fh=13*s,boxes=P.map(p=>[X(p.x)-8*s,Y(p.y)-8*s,X(p.x)+8*s,Y(p.y)+8*s]);
  const hit=(r)=>boxes.some(b=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]);
  [...P].sort((p,q)=>Math.hypot(X(q.x)-mx,Y(q.y)-my)-Math.hypot(X(p.x)-mx,Y(p.y)-my)).sort((p,q)=>(q.i===st.sel)-(p.i===st.sel)).forEach(p=>{const t=shortName(p.u.n),w=ctx.measureText(t).width,px=X(p.x),py=Y(p.y);
    const cands=[[px+11*s,py+4*s,'left'],[px-11*s,py+4*s,'right'],[px-w/2,py-12*s,'left'],[px-w/2,py+20*s,'left']];
    for(const [lx,ly,al] of cands){const x0=al==='right'?lx-w:lx,r=[x0-1,ly-fh+2*s,x0+w+1,ly+3*s];if(r[0]<bx0+ml||r[2]>bx0+bw)continue;
      const own=boxes.indexOf(boxes.find((b,k)=>P[k]===p));const others=boxes.filter((b,k)=>P[k]!==p);if(others.some(b=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]))continue;
      ctx.textAlign=al;ctx.lineWidth=3*s;ctx.strokeStyle=LIGHT['--bg'];ctx.strokeText(t,lx,ly);ctx.fillStyle=LIGHT['--fg'];ctx.fillText(t,lx,ly);boxes.push(r);break}});
  ctx.textAlign='left';
}
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
function footText(mode,v){
  const parts=['Fuente: SDP y DANE, Encuesta Multipropósito 2021 y 2025 (2025 provisional). Cálculos propios por UPL (Decreto 555 de 2021).'];
  if(mode==='pl'||mode==='tr')parts.push('2021 y 2025 comparten escala (quintiles).'+($('#hatch').checked?' Rayado: CV > 15 %, cifra poco precisa.':''));
  if(mode==='tr'||mode==='va')parts.push((isMoney(v)?'Variación porcentual nominal (pesos corrientes, sin descontar inflación).':v.u==='%'?'Variación en puntos porcentuales.':'Diferencia simple.')+' Cambio significativo: prueba z al 95 % con los CV publicados.'+($('#dimns').checked?' Atenuadas: sin cambio significativo.':'')+` ${cap(PAL_D[$('#palD').value].dn)}: baja; ${PAL_D[$('#palD').value].up}: sube.`);
  if(mode==='sc')parts.push('Por espacio, algunas UPL del grupo central no llevan nombre.');
  if(mode==='sc'||mode==='bv')parts.push('Cruce ecológico entre promedios de UPL: no indica que los mismos hogares tengan ambas condiciones.');
  const n=notes(v);if(n&&!(mode==='sc'||mode==='bv'))parts.push(n.split('. ')[0].replace(/\.$/,'')+'.');
  return parts.join(' ');
}
function finishExport(){const t=threadText();$('#expText').value=t}
function threadText(){
  const mode=$('#expMode').value;
  if(mode==='sc'||mode==='bv'){if(!XS)return '';const ML={a:'2021',b:'2025',d:'variación 2021–2025'};
    return `Cruce por UPL de Bogotá: ${XS.vx.d.toLowerCase()} (${ML[XS.mX]}) frente a ${XS.vy.d.toLowerCase()} (${ML[XS.mY]}). Correlación r = ${nf2.format(XS.r)}, relación ${XS.str}. Es una asociación entre territorios, no entre hogares. Fuente: EM 2021 y 2025 (SDP, DANE).`}
  const v=V[st.vi],ci=st.ci,B=v.bog[ci],chB=change(v,{a:B[0],ca:B[1],b:B[2],cb:B[3]}),sc=sigCounts(v,ci);
  const cat=v.u==='%'&&v.cats.length>1?` (${v.cats[ci]})`:'';
  return `${v.d}${cat}, Bogotá: ${fmt(v,B[0])} en 2021 y ${fmt(v,B[2])} en 2025 (${varTxt(v,chgVal(v,chB))}${chB&&chB.sig==='ns'?', sin cambio significativo':chB&&chB.sig!=='nd'?', cambio significativo':''}). ${hasN(v)&&cntB(v,ci,21)!=null&&cntB(v,ci,25)!=null?(v.nref?`Universo de referencia: ${fmtNs(cntB(v,ci,21))} ${unoun(v)} en 2021 y ${fmtNs(cntB(v,ci,25))} en 2025. `:`Equivale a unas ${fmtNs(cntB(v,ci,21))} ${unoun(v)} en 2021 y ${fmtNs(cntB(v,ci,25))} en 2025. `):''}Por UPL: ${sc.up} suben y ${sc.down} bajan de forma significativa; ${sc.ns} sin cambio significativo.${isMoney(v)?' Pesos corrientes.':''} Fuente: EM 2021 y 2025 (SDP, DANE; 2025 provisional).`;
}
async function saveExport(){
  const cv=$('#expCanvas'),msg=$('#expMsg');const mode=$('#expMode').value,f=$('#expFmt').value;
  const id=mode==='sc'||mode==='bv'?(XS?XS.vx.id+'_x_'+XS.vy.id:'cruce'):V[st.vi].id;
  const name=`upl_${id}_${{pl:'planos',tr:'tres-planos',va:'variacion',sc:'dispersion',bv:'bivariado'}[mode]}_${{'169':'16x9','45':'4x5','11':'1x1','916':'historia-9x16'}[f]}.png`.replace(/[^\w.-]+/g,'_');
  const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
  const dl=window.claude?.use?await window.claude.use('downloads'):null;
  if(dl){try{await dl.save({filename:name,data:blob});msg.textContent='Imagen guardada: '+name}catch(e){msg.textContent=e&&e.code==='declined'?'Descarga cancelada.':'No se pudo guardar aquí. Haga clic derecho sobre la vista previa y elija «Guardar imagen como…».'}}
  else{try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();msg.textContent='Descarga iniciada: '+name}catch(e){msg.textContent='Haga clic derecho sobre la vista previa y elija «Guardar imagen como…».'}}
}
function initExport(){
  ['#expMode','#expFmt','#expBg'].forEach(s=>$(s).addEventListener('change',drawExport));
  $('#expSave').addEventListener('click',saveExport);
  document.querySelectorAll('[data-exp]').forEach(b=>b.addEventListener('click',()=>{$('#expMode').value=b.dataset.exp;drawExport();$('#exportar').scrollIntoView({behavior:'smooth',block:'start'})}));
  if(document.fonts)document.fonts.ready.then(()=>{hatchPat=null;queueExport()});
}


// ---------- palettes (sequential for the years, diverging for the change) ----------
const PAL_S={naranja:{n:'Naranjas (predeterminada)',c:null},azules:{n:'Azules',c:['#deebf7','#9ecae1','#5aa2d6','#2b6cb0','#0b2f66']},verdes:{n:'Verdes',c:['#e5f5e0','#a1d99b','#5fb56a','#238b45','#00441b']},
  morados:{n:'Morados',c:['#efedf5','#c2bfe0','#9e9ac8','#6a51a3','#3f007d']},coralmarino:{n:'Coral a azul marino',c:['#fbe3d6','#f4a582','#e8594a','#8e3b6b','#2a2a6e']},
  viridis:{n:'Viridis',c:['#fde725','#5ec962','#21918c','#3b528b','#440154']},magma:{n:'Magma',c:['#fcfdbf','#fc8961','#b73779','#51127c','#000004']},grises:{n:'Grises',c:['#ececec','#bdbdbd','#8f8f8f','#5e5e5e','#252525']}};
const PAL_D={azulrojo:{n:'Azul baja / rojo sube (predeterminada)',c:null,dn:'azul',up:'rojo'},verdemorado:{n:'Verde baja / morado sube',c:['#1b7837','#8fcf8a','#efe9de','#c2a5cf','#762a83'],dn:'verde',up:'morado'},
  turquesamarron:{n:'Turquesa baja / marrón sube',c:['#01665e','#80cdc1','#efe9de','#dfc27d','#8c510a'],dn:'turquesa',up:'marrón'},
  moradonaranja:{n:'Morado baja / naranja sube',c:['#4b2991','#b2abd2','#efe9de','#fdb863','#d95f02'],dn:'morado',up:'naranja'},
  rojoazul:{n:'Rojo baja / azul sube (invertida)',c:['#c9372c','#f1a089','#efe9de','#8fbde3','#24589c'],dn:'rojo',up:'azul'}};
const LIGHT_DEF={};
function applyPal(){
  const sk=$('#palS').value,dk=$('#palD').value,root=document.documentElement;
  SW.forEach((k,i)=>{const c=PAL_S[sk].c;if(c)root.style.setProperty(k,c[i]);else root.style.removeProperty(k)});
  DW.forEach((k,i)=>{const c=PAL_D[dk].c;if(c&&i!==2)root.style.setProperty(k,c[i]);else root.style.removeProperty(k)});
  $('#palPrev').innerHTML='<span>'+SW.map(k=>`<i style="background:var(${k})"></i>`).join('')+'</span><span>'+DW.map(k=>`<i style="background:var(${k})"></i>`).join('')+'</span>';
  try{localStorage.setItem('upl_pal',JSON.stringify([sk,dk]))}catch(e){}
}
function initPal(){
  $('#palS').innerHTML=Object.entries(PAL_S).map(([k,p])=>`<option value="${k}">${p.n}</option>`).join('');
  $('#palD').innerHTML=Object.entries(PAL_D).map(([k,p])=>`<option value="${k}">${p.n}</option>`).join('');
  try{const s=JSON.parse(localStorage.getItem('upl_pal')||'null');if(s){if(PAL_S[s[0]])$('#palS').value=s[0];if(PAL_D[s[1]])$('#palD').value=s[1]}}catch(e){}
  applyPal();['#palS','#palD'].forEach(s=>$(s).addEventListener('change',()=>{applyPal();render()}));
}

function renderSelbar(){const el=$('#selbar');if(st.sel==null||!V.length){el.hidden=true;return}
  const v=V[st.vi],u=U[st.sel],c=cell(v,st.ci,st.sel),ch=change(v,c);el.hidden=false;
  el.innerHTML=`<span class="num-b">${unum(u)}</span><b>${u.n}</b><span class="v">2021 <strong>${fmt(v,c.a)}</strong></span><span class="v">2025 <strong>${fmt(v,c.b)}</strong></span><span class="v">Cambio <strong>${chgTxt(v,ch)}</strong></span>${sigChip(ch)}${hasN(v)?`<span class="v">${v.nref?'Universo':'≈'} <strong>${fmtNs(cntU(v,st.ci,st.sel,25))}</strong> ${unoun(v)} en 2025</span>`:''}<span class="sp"></span><button class="btn" type="button" id="selGo">Detalle ↓</button><button class="btn" type="button" id="selX" aria-label="Quitar selección">✕</button>`;
  $('#selGo').addEventListener('click',()=>$('#detail').scrollIntoView({behavior:'smooth',block:'start'}));
  $('#selX').addEventListener('click',()=>{st.sel=null;render()});
}
function initMobile(){
  const narrow=window.matchMedia('(max-width:700px)');
  $('#opts').open=!narrow.matches;narrow.addEventListener?.('change',e=>{$('#opts').open=!e.matches});
  if(narrow.matches&&$('#labels').value==='nm')$('#labels').value='num';
  document.querySelectorAll('.ptabs button').forEach(b=>b.addEventListener('click',()=>{$('#planes').dataset.tab=b.dataset.t;document.querySelectorAll('.ptabs button').forEach(x=>x.setAttribute('aria-selected',x===b?'true':'false'))}));
}
fetch('data.json').then(r=>r.json()).then(d=>{V=d;$('#nInd').textContent=V.length;init()}).catch(()=>{$('#indTitle').textContent='No se pudieron cargar los datos del visor. Recargue la página.'});
})();

import pickle,re,sys,collections,difflib,statistics
sys.path.insert(0,'.')
from build import norm
A,B=pickle.load(open('AB.pkl','rb'))
a={t['cod']:t for t in A}; b={t['cod']:t for t in B}
RECOD={'nhcdp31':'nhcdp20_n','nhccp45':'nhccp40r','nhccp44':'nhccp40q','nhcdp24':'nhccp40s','nhcdp26':'nhccp40t','nhccp41a':'nhccp40pa','nhccp44a':'nhccp40qa','nhccp45a':'nhccp40ra','nhcdp26a':'nhccp40ta'}
def pct_cv_cols(hdr,yr):
    idx=[]
    for i,h in enumerate(hdr):
        if yr==2021 and (h.startswith('Porcentaje_cv.') or h=='Promedio_cv'): idx.append((i,h.split('.',1)[-1]))
        if yr==2025 and (h.endswith('(%) CV') or h=='Promedio CV'): idx.append((i,h.replace('(%) CV','').strip()))
    return idx
def blk(t,kind):
    out=[]
    for bb in t['blocks']:
        ti=(bb['title'] or '').lower()
        if kind=='upl' and ('upl' in ti.rsplit(' - ',2)[-1] or 'unidades de planeamiento' in ti): out.append(bb)
        if kind=='bog' and ti.endswith('bogotá'): out.append(bb)
        if kind=='loc' and ti.endswith('localidades'): out.append(bb)
        if kind=='utiem' and ti.endswith('utiem'): out.append(bb)
    return out
def cvstats(t,kind,excl_na=True):
    cells=[];zeros=0;n=0
    for bb in blk(t,kind):
        cols=pct_cv_cols(bb['hdr'],t['yr'])
        for r in bb['data']:
            if kind=='bog' and t['yr']==2025 and 'urbano' in str(r[1]).lower()+'' or (kind=='bog' and 'rural' in str(r[1]).lower()): continue
            n+=1
            for i,c in cols:
                if excl_na and norm(c) in ('na','no sabe','no responde','no sabe no responde','no informa'): continue
                v=r[i] if i<len(r) else None
                if v is None or v=='' or v==0: zeros+=1; continue
                try: cells.append(float(v))
                except: zeros+=1
    if not cells: return dict(n=n,cells=0,p15=None,p30=None,med=None,sin=zeros)
    return dict(n=n,cells=len(cells),p15=round(100*sum(c>15 for c in cells)/len(cells),1),p30=round(100*sum(c>30 for c in cells)/len(cells),1),med=round(statistics.median(cells),1),sin=zeros,mx=round(max(cells),1))
def ctype(t): return 'Promedio' if any('Promedio' in c for c in t['cats']) else 'Categórica'
def unit(t):
    d=t['desc']
    for u in ('Viviendas','Hogares','Personas'):
        if d.startswith(u): return u
    return 'Promedio ('+t['cap']+')'
rows=[]
used25=set()
for c,t in a.items():
    c25=c if c in b else RECOD.get(c)
    u=b.get(c25) if c25 else None
    if u: used25.add(c25)
    st={}
    if not u: estado='Solo 2021'
    else:
        ca=set(norm(x) for x in t['cats'] if norm(x)!='na'); cb=set(norm(x).replace('promedio','promedio') for x in u['cats'])
        ca={x.replace('promedio ','') if x.startswith('promedio') else x for x in ca}
        estado='Recodificado (mismo concepto)' if c25!=c else ('Mismas categorías' if ca==cb else 'Categorías distintas')
        st['solo_cat21']='; '.join(sorted(ca-cb)); st['solo_cat25']='; '.join(sorted(cb-ca))
    r=dict(cod21=c,cod25=c25 if u else '',cap=t['cap'],desc=t['desc'],tipo=ctype(t),estado=estado,hoja21=t['sheet'],hoja25=u['sheet'] if u else '',
           cats21='; '.join(x for x in t['cats']),cats25='; '.join(u['cats']) if u else '',**st)
    for yr,tt in ((2021,t),(2025,u)):
        if not tt: continue
        for k in ('bog','upl'):
            s=cvstats(tt,k); r[f'{k}{yr}']=s
    if u:
        for k in ('loc','utiem'): r[f'{k}2025']=cvstats(u,k)
    r['nota21']=t.get('nota') or ''
    rows.append(r)
for c,u in b.items():
    if c in used25: continue
    r=dict(cod21='',cod25=c,cap=u['cap'],desc=u['desc'],tipo=ctype(u),estado='Solo 2025 (nuevo)',hoja21='',hoja25=u['sheet'],cats21='',cats25='; '.join(u['cats']))
    for k in ('bog','upl','loc','utiem'): r[f'{k}2025']=cvstats(u,k)
    rows.append(r)
pickle.dump(rows,open('rows.pkl','wb'))
print(collections.Counter(r['estado'] for r in rows))
for cap in sorted(set(r['cap'] for r in rows)):
    cc=collections.Counter(r['estado'] for r in rows if r['cap']==cap); print(cap,dict(cc))
ex=[r for r in rows if r['estado']=='Categorías distintas']
for r in ex[:25]: print(r['cod21'],r['desc'][:60],'| -',r['solo_cat21'][:80],'| +',r['solo_cat25'][:80])

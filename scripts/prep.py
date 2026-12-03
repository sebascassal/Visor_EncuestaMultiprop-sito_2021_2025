import pickle,re,json,sys
sys.path.insert(0,'.')
from build import norm
A,B=pickle.load(open('AB.pkl','rb')); rows=pickle.load(open('rows.pkl','rb'))
U,C,V=pickle.load(open('adic.pkl','rb'))
a={t['cod']:t for t in A}; b={t['cod']:t for t in B}
LABEL_ONLY={'npcep5','npchp24ab','npchp24bb','npchp28b'}
def f(x):
    try: return float(x)
    except: return None
def upl_block(t):
    out={}
    for bb in t['blocks']:
        ti=(bb['title'] or '').lower()
        if ti.endswith(' - upl') or 'unidades de planeamiento' in ti:
            for r in bb['data']:
                try: k='UPL%02d'%int(str(r[0]).strip())
                except: continue
                out[k]=(dict(zip(bb['hdr'],r)),str(r[1]))
    return out
def bog_row(t):
    bb=t['blocks'][0]; r=bb['data'][0]; return dict(zip(bb['hdr'],r))
def series(t,yr):
    """returns {catnorm:(label, valfn)} where value = (pct or prom, cv) dict per upl"""
    hdr=t['blocks'][0]['hdr']; cats={}
    for h in hdr:
        if yr==2021:
            m=re.match(r'Porcentaje\.(.*)',h)
            if m: cats[m.group(1)]=('Porcentaje.'+m.group(1),'Porcentaje_cv.'+m.group(1))
            if h=='Promedio': cats['Promedio']=('Promedio','Promedio_cv')
        else:
            if h.endswith(' (%)'): c=h[:-4]; cats[c]=(h,c+'(%) CV')
            if h=='Promedio': cats['Promedio']=('Promedio','Promedio CV')
    return cats
ORDER=['UPL%02d'%i for i in range(1,34)]
def extract(t21,t25,cod21,cod25,positional=False):
    s21=series(t21,2021); s25=series(t25,2025)
    s21={k:v for k,v in s21.items() if norm(k) not in ('na',)}
    pairs=[]
    n25={norm(k):k for k in s25}
    for k in s21:
        if norm(k) in n25: pairs.append((k,n25[norm(k)]))
    if positional and len(s21)==len(s25) and len(pairs)<len(s21):
        pairs=list(zip(s21.keys(),s25.keys()))
    if not pairs: return None
    u21=upl_block(t21); u25=upl_block(t25); b21=bog_row(t21); b25=bog_row(t25)
    cats=[];V21=[];C21=[];V25=[];C25=[];B=[]
    for k21,k25 in pairs:
        h21=s21[k21]; h25=s25[k25]
        cats.append(k25)
        rnd=lambda x,nd: (round(x,nd) if x is not None else None)
        nd=1 if k21=='Promedio' and (f(b21.get(h21[0])) or 0)>100 else 2
        V21.append([rnd(f(u21[u][0].get(h21[0])),nd) if u in u21 else None for u in ORDER])
        C21.append([rnd(f(u21[u][0].get(h21[1])),1) if u in u21 else None for u in ORDER])
        V25.append([rnd(f(u25[u][0].get(h25[0])),nd) if u in u25 else None for u in ORDER])
        C25.append([rnd(f(u25[u][0].get(h25[1])),1) if u in u25 else None for u in ORDER])
        B.append([rnd(f(b21.get(h21[0])),nd),rnd(f(b21.get(h21[1])),1),rnd(f(b25.get(h25[0])),nd),rnd(f(b25.get(h25[1])),1)])
    # zero = no data
    for M in (V21,V25):
        for row in M:
            for i,x in enumerate(row):
                if x==0: pass
    return dict(cats=cats,v21=V21,c21=C21,v25=V25,c25=C25,bog=B)
GASTO_RE=re.compile(r'valor (mensual )?(pagad|de la cuota|del arriendo|mensual pagado)|pagado|cuota de administraci|arriendo o leasing|cuota del cr[eé]dito|combustible|precios corrientes\) por')
NOGASTO=re.compile(r'ingreso|subsidio|salario|prima|beca|cr[eé]dito educativo|dispuesto|valor actual|recibid|bonificac|donaci|descuento|mercados que|ganancia|declaraci[oó]n de renta|compra de la vivienda')
def theme(cap,desc,tipo):
    if tipo=='Promedio' and GASTO_RE.search(desc.lower()) and not NOGASTO.search(desc.lower()): return 'Gasto del hogar (componentes)'
    return cap
VARS=[]
for r in rows:
    if not (r['cod21'] and r['cod25']): continue
    t21=a[r['cod21']]; t25=b[r['cod25']]
    pos = r['cod21'] in LABEL_ONLY or r['estado']=='Recodificado (mismo concepto)'
    e=extract(t21,t25,r['cod21'],r['cod25'],pos)
    if not e: continue
    d=re.sub(r'^(Hogares|Personas|Viviendas) según Promedio','Promedio',r['desc'])
    unit='prom' if e['cats']==['Promedio'] else '%'
    VARS.append(dict(id=r['cod25'],k21=r['cod21'],t=theme(r['cap'] or b[r['cod25']]['cap'],d,'Promedio' if unit=='prom' else 'Cat'),d=d,u=unit,est=r['estado'],h21='Principal 2021 · '+r['hoja21'],h25='Principal 2025 · '+r['hoja25'],**e))
# compuestos
u21={t['cod']:t for t in U}; v25={t['cod']:t for t in V}
COMP={'n_ingpcugaj8':'n_ingpcugaj13'}
SYN={'si':['si','con deficit','pobre'],'privado':['pobre','privado']}
NICE={'n_ocupados':'Tasa de ocupación (ocupados / población en edad de trabajar)','n_fuerza_trabajo':'Tasa global de participación (fuerza laboral / PET)','n_pet':'Población en edad de trabajar (% de la población)'}
def extract_c(t21,t25):
    s21={k:v for k,v in series(t21,2021).items() if norm(k)!='na'}; s25=series(t25,2025)
    k21=list(s21)[0]; cand=SYN.get(norm(k21),[norm(k21)])
    k25=next((k for k in s25 if norm(k) in cand),None)
    if not k25: return None
    rnd=lambda x,nd: (round(x,nd) if x is not None else None)
    u21=upl_block(t21); u25=upl_block(t25); b21=bog_row(t21); b25=bog_row(t25)
    h21=s21[k21]; h25=s25[k25]; nd=0 if k21=='Promedio' else 2
    lab=k21 if k21!='Sí' else 'Sí'
    return dict(cats=[lab],v21=[[rnd(f(u21[u][0].get(h21[0])),nd) if u in u21 else None for u in ORDER]],c21=[[rnd(f(u21[u][0].get(h21[1])),1) if u in u21 else None for u in ORDER]],
      v25=[[rnd(f(u25[u][0].get(h25[0])),nd) if u in u25 else None for u in ORDER]],c25=[[rnd(f(u25[u][0].get(h25[1])),1) if u in u25 else None for u in ORDER]],
      bog=[[rnd(f(b21.get(h21[0])),nd),rnd(f(b21.get(h21[1])),1),rnd(f(b25.get(h25[0])),nd),rnd(f(b25.get(h25[1])),1)]])
CV={}
for k21,t21 in u21.items():
    k25=COMP.get(k21,k21)
    if k25 not in v25: continue
    t25=v25[k25]; e=extract_c(t21,t25)
    if not e: print('skip',k21); continue
    d=NICE.get(k21,t21['desc'])
    if k21=='n_ingpcugaj8': d+=' (2021: n_ingpcugaj8 · 2025: n_ingpcugaj13, verificar metodología; pesos corrientes)'
    CV[k21]=e
    VARS.append(dict(id=k25,k21=k21,t='Indicadores compuestos',d=d,u='prom' if e['cats']==['Promedio'] else '%',est='Compuesto',h21='Compuestos UPL 2021 · '+t21['sheet'],h25='Variables adicionales 2025 · '+t25['sheet'],**e))
# tasa de desempleo: 2021 derivada (1 - TO/TGP); 2025 directa
o25=v25['n_ocupados']; s25=series(o25,2025); u25=upl_block(o25); b25=bog_row(o25); h=s25['Desocupados']
TO=CV['n_ocupados']; TG=CV['n_fuerza_trabajo']
def td(to,tg): return round(100*(1-to/tg),2) if to and tg else None
VARS.append(dict(id='td',k21='n_ocupados/n_fuerza_trabajo',t='Indicadores compuestos',d='Tasa de desempleo (desocupados / fuerza laboral). 2021 derivada como 1 − TO/TGP, sin CV',u='%',est='Compuesto',
  h21='Compuestos UPL 2021 · derivada de n_ocupados y n_fuerza_trabajo',h25='Variables adicionales 2025 · '+o25['sheet'],cats=['Desocupados'],
  v21=[[td(a_,b_) for a_,b_ in zip(TO['v21'][0],TG['v21'][0])]],c21=[[None]*33],
  v25=[[round(f(u25[u][0].get(h[0])),2) if u in u25 else None for u in ORDER]],c25=[[round(f(u25[u][0].get(h[1])),1) if u in u25 else None for u in ORDER]],
  bog=[[td(TO['bog'][0][0],TG['bog'][0][0]),None,round(f(b25.get(h[0])),2),round(f(b25.get(h[1])),1)]]))
def sg(d):
    d=d.lower()
    if re.search('menores de 5|niños menores',d): return 'Primera infancia'
    if re.search('escolar|matr[ií]cula|educativo|cursos|útiles|rifas|pensi[oó]n en el',d): return 'Educación'
    if re.search('salud|consulta|medic|vacunas|laboratorio|psicolog|terapia|hospital|cirug|lentes|cuidador',d): return 'Salud'
    if re.search('celular|aplicaciones',d): return 'Comunicaciones y entretenimiento'
    return 'Vivienda y servicios'
for v in VARS:
    if v['t'].startswith('Gasto'): v['sg']=sg(v['d'])
print(len(VARS))
import collections
print(collections.Counter(v['t'] for v in VARS))
for v in VARS:
    if v['t']=='Indicadores compuestos': print(v['id'],v['cats'],v['bog'][:2])
json.dump(VARS,open('viz/vars.json','w'),ensure_ascii=False,separators=(',',':'))

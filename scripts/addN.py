"""Añade a data.json el universo (N: personas, hogares o viviendas) al que se refiere cada porcentaje,
por UPL y para Bogotá, en 2021 y 2025. N se obtiene de los cuadros de salida: N = Total_k / (Porcentaje_k/100),
usando la categoría k con mayor porcentaje (la más estable). Así, número = porcentaje × N / 100."""
import pickle,json,re,sys,collections
sys.path.insert(0,'.')
A,B=pickle.load(open('AB.pkl','rb')); U,C,Vv=pickle.load(open('adic.pkl','rb'))
SRC={'Principal 2021':A,'Compuestos UPL 2021':U,'Principal 2025':B,'Variables adicionales 2025':Vv}
IDX={k:{t['sheet']:t for t in T} for k,T in SRC.items()}
ORDER=['UPL%02d'%i for i in range(1,34)]
def f(x):
    try: return float(x)
    except: return None
def pairs(hdr):
    P=[]
    for h in hdr:
        m=re.match(r'Total\.(.*)',h)
        if m and 'Porcentaje.'+m.group(1) in hdr: P.append((h,'Porcentaje.'+m.group(1)))
        if h+' (%)' in hdr: P.append((h,h+' (%)'))
    return P
def N(row,P,pref=None):
    best=None
    if pref:
        Pm=[(th,ph) for th,ph in P if re.sub(r'^Total\.','',th).strip().lower()==pref.strip().lower()]
        if Pm: P=Pm
    for th,ph in P:
        t,p=f(row.get(th)),f(row.get(ph))
        if t and p and p>0 and (best is None or p>best[0]): best=(p,t*100/p)
    return round(best[1]) if best else None
def get(h,pref=None):
    src,sheet=h.split(' · ',1)
    t=IDX.get(src,{}).get(sheet)
    if not t: return None
    bog=dict(zip(t['blocks'][0]['hdr'],t['blocks'][0]['data'][0])); P=pairs(t['blocks'][0]['hdr'])
    up={}
    for bb in t['blocks']:
        ti=(bb['title'] or '').lower()
        if ti.endswith(' - upl') or 'unidades de planeamiento' in ti:
            Pb=pairs(bb['hdr'])
            for r in bb['data']:
                try: k='UPL%02d'%int(str(r[0]).strip())
                except: continue
                up[k]=N(dict(zip(bb['hdr'],r)),Pb,pref)
    return [up.get(k) for k in ORDER], N(bog,P,pref)
D=json.load(open('viz/data.json')); st=collections.Counter()
for v in D:
    if v['u']!='%': continue
    pref=v['cats'][0] if len(v['cats'])==1 else None
    a=get(v['h21'],pref); b=get(v['h25'],pref)
    if a: v['n21'],v['nb21']=a
    if b: v['n25'],v['nb25']=b
    st['a' if a and a[1] else 'noa']+=1; st['b' if b and b[1] else 'nob']+=1
    w=(v['d'].split() or [''])[0]; v['un']=w if w in ('Personas','Hogares','Viviendas') else None
    st['un:'+str(v['un'])]+=1
print(st)
json.dump(D,open('viz/data.json','w'),ensure_ascii=False,separators=(',',':'))

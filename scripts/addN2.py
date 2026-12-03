"""Completa la cobertura de números en data.json (se corre después de addN.py):
1) Tasa de desempleo 2021 (derivada): su universo es la fuerza laboral = TGP × PET / 100 por UPL.
2) Promedios (sin conteos publicados): se les asigna el universo de referencia de su unidad
   (total de personas, hogares o viviendas de la UPL), marcado con nref=True.
3) Unidad de los porcentajes sin unidad en la descripción: se toma del título del cuadro 2025."""
import pickle,json,sys,collections
sys.path.insert(0,'.')
A,B=pickle.load(open('AB.pkl','rb')); U,C,Vv=pickle.load(open('adic.pkl','rb'))
IDX={'Principal 2025':{t['sheet']:t for t in B},'Variables adicionales 2025':{t['sheet']:t for t in Vv}}
D=json.load(open('viz/data.json')); by={v['id']:v for v in D}; st=collections.Counter()
def unit25(v):
    src,sh=v['h25'].split(' · ',1); t=IDX.get(src,{}).get(sh)
    w=(t['blocks'][0]['title'] or '').split()[0] if t else ''
    return w if w in ('Personas','Hogares','Viviendas') else None
# 1) TD 2021
ft,td=by['n_fuerza_trabajo'],by['td']
td['n21']=[round(p*N/100) if p is not None and N else None for p,N in zip(ft['v21'][0],ft['n21'])]
td['nb21']=round(ft['bog'][0][0]*ft['nb21']/100)
for v in D:
    if v['u']=='%' and not v.get('un'):
        v['un']='Personas' if v['id'] in ('n_pet','n_fuerza_trabajo','n_ocupados','td') else unit25(v)
# 2) promedios
REF={'Personas':by['npcep6'],'Hogares':by['nhccp1'],'Viviendas':by['nvcbp1']}
for v in D:
    if v['u']!='prom': continue
    un=unit25(v) or ('Personas' if 'por persona' in v['d'] else None)
    r=REF[un]; v['un']=un; v['nref']=True
    for y in ('21','25'): v['n'+y]=list(r['n'+y]); v['nb'+y]=r['nb'+y]
    st[un]+=1
print(st, 'td nb21',td['nb21'], 'sin unidad:',[v['id'] for v in D if not v.get('un')])
json.dump(D,open('viz/data.json','w'),ensure_ascii=False,separators=(',',':'))

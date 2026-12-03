import pickle,sys
sys.path.insert(0,'.')
from build import load
U=load('p_20230913em2021_adicionales_cruces_UPL_conCV.pkl',2021)
C=load('p_20240527em2021_adicionales_cruces_cantidad_conCV.pkl',2021)
V=load('p_20261022_variables_adicionales_concv_vf__1_.pkl',2025)
_,B=pickle.load(open('AB.pkl','rb')); bcod={t['cod'] for t in B}
u={t['cod']:t for t in U}; c={t['cod']:t for t in C}; v={t['cod']:t for t in V}
allc=list(dict.fromkeys(list(c)+list(u)+list(v)))
def bog(t):
    bb=t['blocks'][0]; r=bb['data'][0]
    out={}
    for h,x in zip(bb['hdr'],r):
        if (h.startswith('Porcentaje.') or h.endswith(' (%)') or h in('Promedio',)) : out[h.replace('Porcentaje.','').replace(' (%)','')]=round(x,2) if isinstance(x,float) else x
    return out
rows=[]
for k in allc:
    rows.append((k,(c.get(k) or u.get(k) or v.get(k))['desc'],'X' if k in u else '','X' if k in c else '','X' if k in v else '','X' if k in bcod else ''))
    print(rows[-1][0],'|',rows[-1][1][:70],'| UPL21',rows[-1][2],'| Cant21',rows[-1][3],'| 25',rows[-1][4], '| main25',rows[-1][5])
for k in v:
    t21=c.get(k) or u.get(k)
    print(k, 'B21' ,bog(t21) if t21 else None,'| B25',bog(v[k]))
for k in ('n_ingpcugaj8','n_ingpcugarr'): print(k,bog((c.get(k) or u.get(k))))
print([ (bb['title'],len(bb['data'])) for bb in C[0]['blocks']])
pickle.dump((U,C,V),open('adic.pkl','wb'))

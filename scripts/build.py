import pickle,re,collections,unicodedata,json
def norm(s):
    s=unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().lower()
    s=s.replace('\xa0',' '); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def cats(hdr,yr):
    out=[]
    for h in hdr[2:]:
        if h=='Cantidad' or h.endswith('_cv') or h.endswith(' CV'): continue
        if h=='Promedio': out.append('Promedio'); continue
        if yr==2021:
            m=re.match(r'(Total|Porcentaje|Promedio|Mediana)(_cv)?\.(.*)',h)
            if m and not m.group(2) and m.group(1) in('Total','Promedio','Mediana'): out.append(m.group(3) if m.group(1)=='Total' else m.group(1)+':'+m.group(3))
            elif not m: out.append('?'+h)
        else:
            if h.endswith('CV') or h.endswith('(%)'): continue
            out.append(h)
    return out
def load(p,yr):
    res=pickle.load(open(p,'rb')); T=[]
    for m in res:
        t=m['title'] or ''
        mm=re.match(r'([^:]+):\s*(.*)',t)
        cap=mm.group(1) if mm else ''; desc=mm.group(2) if mm else t
        b=m['blocks'][0]
        unit=desc.split(' ')[0]
        T.append(dict(yr=yr,sheet=m['sheet'],cap=cap,desc=desc,cod=(m.get('codigo') or '').strip(),sub=m.get('subtitle'),unit=unit,
           cats=cats(b['hdr'],yr),desag=[(bb['title'] or '').split(' - ',1)[-1] for bb in m['blocks']],blocks=m['blocks'],nota=m.get('nota_calc')))
    return T
if __name__=="__main__":
  A=load('p_20230913em2021_cruces_UPLconCV.pkl',2021)
  B=load('p_20261026em2025_salida_encuesta_concv_vf_0.pkl',2025)
  pickle.dump((A,B),open('AB.pkl','wb'))
  print(A[0]['cats'],B[0]['cats'])
  c21=collections.Counter(t['cod'] for t in A); c25=collections.Counter(t['cod'] for t in B)
  print('codigos unicos',len(c21),len(c25),'dup21',sum(1 for v in c21.values() if v>1),'dup25',sum(1 for v in c25.values() if v>1))
  print('comunes',len(set(c21)&set(c25)),'solo21',len(set(c21)-set(c25)),'solo25',len(set(c25)-set(c21)))
  print([k for k,v in c21.items() if v>1][:20]); print([k for k,v in c25.items() if v>1][:20])

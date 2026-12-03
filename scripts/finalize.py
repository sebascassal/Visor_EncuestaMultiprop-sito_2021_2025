"""Último paso: limpia los nombres de tema de vars.json y escribe data.json y src/meta.js.
Entradas: viz/vars.json (de prep.py), AB.pkl (de build.py), upl_enc.txt (límites UPL simplificados
y codificados en deltas) y upl_loc.json (porcentaje del área de cada UPL en cada localidad)."""
import json,re,pickle,sys,os
S=sys.argv[1] if len(sys.argv)>1 else '.'
V=json.load(open(os.path.join(S,'viz/vars.json')))
for v in V:
    if v['t']=='': v['t']='G-1a infancia'
    v['t']=re.sub(r'^[A-Z]-','',v['t']).replace('Mdo. Laboral','Mercado laboral').replace('1a infancia','Primera infancia')
geo={}
for line in open(os.path.join(S,'viz/upl_enc.txt')):
    code,rs=line.strip().split('|',1); geo[code]=rs
loc=json.load(open(os.path.join(S,'viz/upl_loc.json')))
A,B=pickle.load(open(os.path.join(S,'AB.pkl'),'rb'))
names={}
for bb in B[0]['blocks']:
    if 'UPL' in (bb['title'] or ''):
        for r in bb['data']: names['UPL%02d'%int(r[0])]=str(r[1]).strip()
meta=dict(upl=[dict(c='UPL%02d'%i,n=names['UPL%02d'%i],g=geo['UPL%02d'%i],l=loc['UPL%02d'%i],rural=i in (1,2,6)) for i in range(1,34)])
json.dump(V,open(os.path.join(S,'viz/data.json'),'w'),ensure_ascii=False,separators=(',',':'))
open(os.path.join(S,'viz/meta.js'),'w').write('window.META='+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+';')

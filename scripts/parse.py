import openpyxl,sys,re,json
f=sys.argv[1]; out=sys.argv[2]
wb=openpyxl.load_workbook(f,read_only=True)
idx={}
res=[]
for ws in wb.worksheets:
    rows=[list(r) for r in ws.iter_rows(values_only=True)]
    if not ws.title.startswith('Tablas'):
        for r in rows:
            c=r[0] if r else None
            if isinstance(c,str):
                m=re.search(r'"(Tablas \d+)\. (.*)"\)',c)
                if m: idx[m.group(1)]=m.group(2)
        continue
    meta={'sheet':ws.title,'title':idx.get(ws.title)}
    blocks=[]; i=0
    for j,r in enumerate(rows):
        c0=r[0] if r else None
        if isinstance(c0,str):
            s=c0.strip()
            if s.startswith('Capítulo'): meta['capitulo']=s.split(':',1)[1].strip()
            elif s.startswith('Código de pregunta'): meta['codigo']=s.split(':',1)[1].strip()
            elif s.startswith('Subpreguntas'): meta['subpreg']=s.split(':',1)[1].strip()
            elif j<12 and not s.startswith('Encuesta') and not s.startswith('NOTA') and 'subtitle' not in meta: meta['subtitle']=s
            elif s.startswith('NOTA sobre'): meta['nota_calc']=s
        # header row
        if isinstance(c0,str) and c0.strip().lower() in ('cod','codigo','código') and j>0:
            title=None
            for k in range(j-1,max(j-4,-1),-1):
                if rows[k] and isinstance(rows[k][0],str): title=rows[k][0].strip(); break
            hdr=[h for h in r if h is not None]
            data=[]
            for rr in rows[j+1:]:
                if not rr or rr[0] is None or (isinstance(rr[0],str) and rr[0].startswith('*')): break
                data.append(rr[:len(hdr)])
            blocks.append({'title':title,'hdr':hdr,'data':data})
    meta['blocks']=blocks
    res.append(meta)
import pickle
pickle.dump(res,open(out,'wb'))
print(f, len(res))

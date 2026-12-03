import pickle,sys,collections
sys.path.insert(0,'.')
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter
rows=pickle.load(open('rows.pkl','rb'))
U,C,V=pickle.load(open('adic.pkl','rb'))
u21,u25,loc25,ut25=pickle.load(open('units.pkl','rb'))
LABEL_ONLY={'npcep5','npchp24ab','npchp24bb','npchp28b'}
wb=Workbook()
H=Font(bold=True,color='FFFFFF'); HF=PatternFill('solid',fgColor='1F4E78')
def sheet(name,header,data,widths=None):
    ws=wb.create_sheet(name); ws.append(header)
    for c in ws[1]: c.font=H; c.fill=HF; c.alignment=Alignment(wrap_text=True,vertical='top')
    for r in data: ws.append(r)
    ws.freeze_panes='A2'; ws.auto_filter.ref=ws.dimensions
    for i,w in enumerate(widths or [],1): ws.column_dimensions[get_column_letter(i)].width=w
    return ws
# LEEME
ws=wb.active; ws.title='LEEME'
txt=["Inventario y mapeo de bases – Encuesta Multipropósito Bogotá 2021 vs 2025",
"Elaborado a partir de los 5 archivos del proyecto (2 dic 2026). Todas las cifras salen de los archivos tal como fueron publicados por SDP/DANE.",
"",
"Hojas:",
"  Archivos: qué contiene cada archivo (tablas, desagregaciones, fecha de cálculo).",
"  Mapeo_preguntas: las 958 preguntas distintas de los archivos 'resultados por pregunta' 2021 (861) y 2025 (783), con su estado de comparabilidad y precisión (CV).",
"  Mapeo_compuestos: indicadores compuestos (pobreza, IPM, déficit, mercado laboral, gasto, etc.) 2021 vs 2025 con el valor Bogotá de cada año.",
"  Precision_territorial: % de celdas con CV>15% por UPL (2021 y 2025), localidad y UTIEM (2025).",
"  Vacios: lista priorizada de vacíos de información y alertas metodológicas, con acción sugerida.",
"",
"Cómo leer la precisión: '% celdas CV>15' = porcentaje de las estimaciones porcentuales (o promedios) de esa tabla y nivel territorial con CV mayor a 15%,",
"umbral que el DANE recomienda no usar. Se excluyen categorías NA/No sabe. 'Sin dato' = celdas vacías, en 0 o con error (#NUM!).",
"Estados de comparabilidad: 'Mismas categorías' (comparable directo), 'Recodificado' (mismo concepto con otro código), 'Categorías distintas' (requiere homologar),",
"'Solo 2021' / 'Solo 2025 (nuevo)' (sin par). La comparabilidad se evaluó por código, texto y categorías; no se revisó el universo/flujo de cada pregunta en los formularios."]
for t in txt: ws.append([t])
ws['A1'].font=Font(bold=True,size=14); ws.column_dimensions['A'].width=160
# Archivos
arch=[
("20230913em2021_cruces_UPLconCV.xlsx (zip)",2021,"Resultados por pregunta",861,"Bogotá (1 fila, sin separar urbano/rural); UPL (33)","Total, %, promedio + CV","2023-09-13","No trae localidades, UPZ ni municipios. Advierte precaución en UPL Cuenca del Tunjuelo, Cerros Orientales y Torca (baja correspondencia con UPZ)."),
("20230913em2021_adicionales_cruces_UPL_conCV.xlsx (zip)",2021,"Indicadores compuestos",56,"Bogotá (1 fila); UPL (33)","Total, %, promedio + CV","2023-09-13","En varias tablas la categoría 'No' aparece rotulada como 'NA' (p. ej. pobreza monetaria). Ingreso con código n_ingpcugaj8."),
("20240527em2021_adicionales_cruces_cantidad_conCV.xlsx (zip)",2021,"Indicadores compuestos",78,"Bogotá total/urbano/rural; Municipios (8) y cabeceras (22) y rural (8); Localidades (20) urbano (19) rural (7); UPZ (95, algunas agrupadas)","Total, %, promedio + CV","2024-05-27","Único archivo 2021 con localidad y UPZ. Rural de Bogotá sin CV (censo en 6 de 8 localidades rurales). Incluye gasto per cápita, tamaño del hogar, discapacidad, LGBTI, migración y tiempos de desplazamiento."),
("20261026em2025_salida_encuesta_concv_vf_0.xlsx",2025,"Resultados por pregunta",783,"Bogotá total/urbano/rural; Localidades (20); UTIEM (70); UPL urbanas (30) y rurales (3); Municipios (8), cabeceras (22) y rural (8); Comunas de Soacha (6)","Total, %, promedio + CV","2026-10-25","Nueva unidad UTIEM (agrupación de UPZ) sin equivalente 2021. No trae UPZ. 7 celdas con #NUM!."),
("20261022_variables_adicionales_concv_vf (1).xlsx",2025,"Indicadores compuestos (variables adicionales)",40,"Igual que el archivo principal 2025","Total, %, promedio + CV","2026-10 (vf)","Solo 40 indicadores (vs 78 en 2021): no trae gasto, estructura demográfica, educación, tamaño del hogar, discapacidad, LGBTI, migración ni tiempos de viaje. Agrega GAD-7 e inseguridad alimentaria (FIES). Ingreso con código n_ingpcugaj13.")]
sheet('Archivos',["Archivo","Año","Tipo","N° tablas","Desagregaciones","Medidas","Fecha de cálculo","Observaciones"],arch,[55,6,28,9,60,22,14,90])
# Mapeo preguntas
def g(r,k,f): return (r.get(k) or {}).get(f)
def alerta(r):
    a=[]
    if r['estado']=='Categorías distintas':
        if r['cod21'] in LABEL_ONLY: a.append('Solo cambia la etiqueta de categorías')
        elif (r.get('solo_cat25') or '').strip()=='no sabe no informa' and not r.get('solo_cat21'): a.append('2025 agrega NS/NI: recalcular % sin esa categoría')
        else: a.append('Categorías cambian: homologar antes de comparar')
    if 'pandemia' in r['desc'].lower() or 'covid' in r['desc'].lower(): a.append('Pregunta coyuntural COVID')
    if 'precios corrientes' in r['desc'].lower() or 'valor' in r['desc'].lower(): a.append('Valor monetario: deflactar (IPC) antes de comparar')
    for k,lab in (('upl2021','UPL 2021'),('upl2025','UPL 2025')):
        p=g(r,k,'p15')
        if p is not None and p>50: a.append(f'Baja precisión {lab} (>50% celdas CV>15)')
    for k,lab in (('bog2021','Bogotá 2021'),('bog2025','Bogotá 2025')):
        if (g(r,k,'p15') or 0)>0: a.append(f'Alguna categoría con CV>15 a nivel {lab}')
    if r['cod25']=='nhccp48_1': a.append('Error de rótulo en 2025: dice "gatos … (Perros)"')
    return '; '.join(a)
data=[]
for r in sorted(rows,key=lambda r:(r['cap'],r['cod21'] or 'zz',r['cod25'])):
    data.append([r['cap'],r['cod21'],r['cod25'],r['desc'],r['tipo'],r['estado'],r['hoja21'],r['hoja25'],r.get('solo_cat21',''),r.get('solo_cat25',''),
       g(r,'bog2021','mx'),g(r,'bog2025','mx'),g(r,'upl2021','p15'),g(r,'upl2025','p15'),g(r,'upl2021','p30'),g(r,'upl2025','p30'),g(r,'loc2025','p15'),g(r,'utiem2025','p15'),alerta(r),r['cats21'],r['cats25']])
sheet('Mapeo_preguntas',["Capítulo","Código 2021","Código 2025","Descripción","Tipo","Estado comparabilidad","Hoja 2021","Hoja 2025","Categorías solo en 2021","Categorías solo en 2025",
 "CV máx Bogotá 2021","CV máx Bogotá 2025","% celdas UPL CV>15 2021","% celdas UPL CV>15 2025","% celdas UPL CV>30 2021","% celdas UPL CV>30 2025","% celdas Localidad CV>15 2025","% celdas UTIEM CV>15 2025","Alertas","Categorías 2021","Categorías 2025"],
 data,[22,13,13,70,11,24,10,10,30,30,9,9,9,9,9,9,9,9,60,40,40])
# Compuestos
u={t['cod']:t for t in U}; c={t['cod']:t for t in C}; v={t['cod']:t for t in V}
def bog(t):
    if not t: return ''
    bb=t['blocks'][0]; r=bb['data'][0]; out=[]
    for h,x in zip(bb['hdr'],r):
        if h.startswith('Porcentaje.') or h.endswith(' (%)') or h=='Promedio':
            out.append(f"{h.replace('Porcentaje.','').replace(' (%)','')}: {x:,.2f}" if isinstance(x,float) else '')
    return ' | '.join(out)
NOTE={'n_ocupados':'2025: "Ocupados (%)" es tasa de ocupación (sobre PET) y "Desocupados (%)" es TD (sobre FL); en 2021 ambos son % de la FL. TD comparable: 13,2% (2021) vs 7,3% (2025).',
'n_pobre_monetario':'Caída grande (35,3% → 21,8%). 2021 es año post-pandemia; confirmar que líneas de pobreza y agregado de ingreso (gaj8 vs gaj13) sean equivalentes.',
'n_pobre_extremo':'Igual que pobreza monetaria: verificar líneas e ingreso.',
'n_ingpcugaj13':'Código distinto al 2021 (n_ingpcugaj8 / n_ingpcugarr): confirmar metodología de imputación; valores nominales, deflactar.',
'n_ingpcugaj8':'Par 2025 probable: n_ingpcugaj13 (verificar). Valor nominal.','n_ingpcugarr':'Par 2025 probable: n_ingpcugaj13 (verificar). Valor nominal.',
'n_pobre_ipm':'En 2025 las privaciones del IPM se rotulan "Pobre/No_pobre" en vez de "Privado/No privado".',
'n_ins_grave':'Nuevo. 2021 midió seguridad alimentaria con otra escala (ELCSA, 15 preguntas nhclp14–30); 2025 usa FIES (8 preguntas nhclnp12_*). No comparables.',
'n_ins_mod_grave':'Nuevo. Ver n_ins_grave.','n_gad7':'Nuevo en 2025, sin línea base 2021.'}
allc=list(dict.fromkeys(list(c)+list(u)+list(v)))
cd=[]
for k in allc:
    t21=c.get(k) or u.get(k); t25=v.get(k)
    par=('Sí' if t21 and t25 else ('Probable (código distinto)' if k in('n_ingpcugaj8','n_ingpcugarr','n_ingpcugaj13') else ('Solo 2021' if t21 else 'Solo 2025')))
    desag21=('UPL' if k in u else '')+(' + Bogotá/Localidad/UPZ/Municipios' if k in c else '')
    note=NOTE.get(k,'')
    if not note and k.startswith('n_gm_'): note='Sin dato 2025 en los archivos recibidos.'
    if not note and k in('n_deficit_cuantitativo','n_cohabitacion','n_hacinamiento_critico','n_hacinamientomit_jer'): note='Cambio notable entre años; revisar si hubo ajuste metodológico del DANE al déficit.'
    cd.append([k,(t21 or t25)['desc'],par,desag21.strip(' +'),'Bogotá/Localidad/UTIEM/UPL/Municipios' if t25 else '',bog(t21),bog(t25),note])
sheet('Mapeo_compuestos',["Código","Indicador","¿Par 2021–2025?","Desagregación 2021","Desagregación 2025","Bogotá 2021 (% o promedio)","Bogotá 2025 (% o promedio)","Nota"],cd,[26,70,18,32,30,55,55,80])
# Precisión territorial
pd=[]
for k in sorted(set(u21)|set(u25)):
    pd.append(['UPL',k,u21.get(k,(None,))[0],u25.get(k,(None,))[0],u21.get(k,(0,0,0))[2],u25.get(k,(0,0,0))[2]])
for k in sorted(loc25): pd.append(['Localidad',k,None,loc25[k][0],None,loc25[k][2]])
for k in sorted(ut25): pd.append(['UTIEM',k,None,ut25[k][0],None,ut25[k][2]])
sheet('Precision_territorial',["Nivel","Unidad","% celdas CV>15 2021","% celdas CV>15 2025","Celdas sin dato 2021","Celdas sin dato 2025"],pd,[12,70,14,14,14,14]).cell(1,8,"Calculado solo sobre las 686 preguntas comparables (UPL) o todas las de 2025 (localidad, UTIEM).")
# Vacios
VAC=[
("Alta","Cobertura territorial","El archivo principal 2021 solo trae Bogotá y UPL. No hay resultados 2021 por localidad ni UPZ para las 861 preguntas (solo para 78 indicadores compuestos).","Comparaciones por localidad 2021–2025 imposibles para la mayoría de preguntas.","Conseguir el archivo SDP 2021 de resultados por pregunta con localidades/UPZ, o los microdatos EM 2021."),
("Alta","Cobertura territorial","2025 introduce UTIEM (70 agrupaciones de UPZ) y no publica UPZ; 2021 publica UPZ (95, algunas agrupadas) solo para compuestos.","No hay serie comparable a escala sub-localidad salvo UPL.","Usar UPL como unidad común. Para UTIEM, reagregar totales de UPZ 2021 (solo compuestos, sin CV) o pedir microdatos."),
("Alta","Indicadores sin par","175 preguntas de 2021 no están en 2025 (45 de condiciones habitacionales: financiamiento de vivienda, agua 24h, sanitario, vehículos; 21 sobre COVID; seguridad alimentaria ELCSA; satisfacción con la vida; uso de computador por sitio).","No hay variación posible para esos temas.","Documentar como discontinuados; usar proxies si existen."),
("Media","Indicadores nuevos","97 preguntas nuevas en 2025 (identidad campesina, habilidades digitales, participación y acción ciudadana, emprendimiento, acoso laboral, FIES, consecuencias COVID, separación de residuos, mascotas).","Solo línea base, sin variación.","Tratar como línea base 2025."),
("Alta","Cambio de definición","Seguridad alimentaria: 2021 usa ELCSA (15 ítems, nhclp14–30); 2025 usa FIES (8 ítems, nhclnp12_*) e índices n_ins_grave / n_ins_mod_grave.","No comparable entre años.","No calcular variación; reportar por separado."),
("Alta","Cambio de definición","Tasa de desempleo (n_ocupados): en 2025 el % de ocupados es sobre PET y el de desocupados sobre FL; en 2021 ambos son sobre FL.","Riesgo de comparar 86,8% vs 61,0% como si fuera lo mismo.","Comparar solo TD: 13,2% (2021) vs 7,3% (2025)."),
("Alta","Cambio de definición","Ingreso per cápita de la UG: 2021 n_ingpcugaj8 / n_ingpcugarr; 2025 n_ingpcugaj13. Pobreza monetaria cae de 35,3% a 21,8%.","Diferencia puede ser en parte metodológica.","Confirmar con SDP/DANE líneas de pobreza y método de imputación; deflactar ingresos con IPC Bogotá."),
("Alta","Vacío de datos","Gasto de los hogares (24 indicadores de gasto total y per cápita), tamaño del hogar, discapacidad, LGBTI, sexo del jefe, migración, ciclo de vida, nivel educativo y tiempos de desplazamiento: están en 2021 pero no en los compuestos 2025.","No se puede medir variación del gasto ni de estos agregados.","Pedir a SDP el archivo de compuestos 2025 completo, o reconstruir parcialmente desde las preguntas del archivo principal."),
("Media","Cambio de categorías","34 preguntas comparten código pero cambian categorías (nivel educativo de padres, posición ocupacional, canales de búsqueda de empleo, cuidado de menores de 5 años, razones de no estudio, identidad sexual). En 11 (sobre todo mercado laboral) solo se agrega NS/NI y en 4 solo cambia la etiqueta; 19 requieren homologación real.","Comparar categoría a categoría puede sesgar.","Homologar categorías (ver columnas 'Categorías solo en…')."),
("Alta","Precisión","A nivel UPL, 35,5% de las celdas 2025 tienen CV>15% (31,3% en 2021); 18,3% superan 30%. 106 preguntas comparables tienen más de la mitad de sus celdas UPL con CV>15 en ambos años. Por UTIEM, 41% de celdas con CV>15.","Muchas variaciones a nivel UPL/UTIEM no son estadísticamente distinguibles.","Usar UPL/localidad solo para indicadores con CV≤15 en ambos años; probar diferencias con los CV (IC aprox.); preferir Bogotá o localidad."),
("Media","Precisión","Las UPL Torca, Sumapaz, Cuenca del Tunjuelo y Cerros Orientales tienen ~45–56% de celdas con CV>15 en ambos años. SDP ya advertía en 2021 baja correspondencia UPZ–UPL en Torca, Cuenca del Tunjuelo y Cerros Orientales.","Comparaciones poco confiables en esas UPL.","Excluirlas o marcarlas en los análisis UPL."),
("Media","Precisión","Bogotá rural 2021 no tiene CV (se hizo censo en 6 de 8 localidades rurales); 2025 sí reporta CV rural. El archivo principal 2021 no separa urbano/rural de Bogotá.","No se puede evaluar la significancia del cambio rural.","Usar el archivo de compuestos 2021 para urbano/rural; tratar la comparación rural con cautela."),
("Media","Insumos faltantes","Ningún archivo trae tamaños de muestra (n sin expandir) ni errores estándar/intervalos; solo CV. Los CV 2021 se declaran 'preliminares' y los 2025 'provisionales'.","No se pueden construir pruebas exactas ni filtrar por n mínimo.","Derivar IC aproximados con estimación×CV; pedir n por celda a SDP."),
("Media","Insumos faltantes","No se cargaron los formularios 2021/2025 ni diccionarios de variables. La comparabilidad se evaluó por código, texto y categorías, no por universo o flujo de la pregunta.","Pueden existir cambios de filtro no detectados.","Cargar formularios/diccionarios para validar las preguntas clave."),
("Media","Insumos faltantes","Valores monetarios (arriendo, valor de vivienda, subsidios, ingreso, gasto) están a precios corrientes.","Comparación nominal 2021–2025 sobrestima crecimiento.","Deflactar con IPC Bogotá (DANE)."),
("Baja","Calidad de archivos","2021 (UPL compuestos) rotula 'No' como 'NA'; 2025 rotula privaciones IPM como 'Pobre/No_pobre'; nhccp48_1 dice '(Perros)' para gatos; 7 celdas #NUM! en 2025 y 1 en 2021; nombres de localidad con espacios no separables; algunas UTIEM con todo en 0 (p. ej. 033 Salitre en vía de acceso).","Errores de lectura si se procesa automáticamente.","Limpiar etiquetas y nombres antes de cruzar."),
("Baja","Expansión","2021 expande con proyecciones CNPV 2018; confirmar el marco/proyecciones usados en 2025 antes de comparar totales absolutos.","Diferencias en totales pueden venir de la proyección.","Comparar preferiblemente porcentajes y tasas."),
]
sheet('Vacios',["Prioridad","Tipo","Descripción","Impacto","Acción sugerida"],VAC,[10,22,100,50,70])
for ws in wb.worksheets[1:]:
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment=Alignment(wrap_text=False,vertical='top')
wb.save('EM_inventario_mapeo_2021_2025.xlsx'); print('ok')

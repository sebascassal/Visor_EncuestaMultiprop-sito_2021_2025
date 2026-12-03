# Visor EM Bogotá por UPL: 2021 frente a 2025

Visor interactivo que compara los resultados de la **Encuesta Multipropósito (EM) de Bogotá** de 2021 y 2025 en las 33 **Unidades de Planeamiento Local (UPL)**. Muestra dos planos con una escala de color común (2021 y 2025), un plano de variación con prueba de significancia, un cruce entre dos indicadores cualesquiera, las fichas de localidad 2025 y un módulo para exportar imágenes autoexplicativas en PNG.

**Visor en línea:** https://sebascassal.github.io/Visor_EncuestaMultiprop-sito_2021_2025/ (requiere GitHub Pages activo; ver abajo).

## Qué incluye

- **723 indicadores comparables**: preguntas idénticas o recodificadas entre años, indicadores compuestos (pobreza, IPM, mercado laboral, déficit habitacional…) y 37 componentes de gasto del hogar.
- **Planos 2021, 2025 y variación**: escala por quintiles común a los dos años; variación en puntos porcentuales (porcentajes) o en % nominal (montos), con rayado para CV > 15 % y atenuación de cambios no significativos.
- **Números estimados en los 723 indicadores, todas sus categorías y los 13 temas**: cada porcentaje por UPL y para Bogotá se traduce en hogares, personas o viviendas (porcentaje × universo de los cuadros de salida de cada año), en el detalle, la tabla, la ficha emergente y la exportación; se puede apagar.
- **Cambios destacados**: en el plano de variación se marcan las 3 UPL con mayor aumento y las 3 con mayor disminución, las atípicas (z robusta ≥ 2 frente a la mediana de las UPL) y las que cambian en sentido contrario a Bogotá, con un panel que las lista.
- **Cruce de indicadores**: dispersión y mapa bivariado por terciles, con correlaciones de Pearson y Spearman y cuadrantes frente a Bogotá.
- **Fichas de localidad 2025** (SDP) enlazadas desde cada UPL.
- **Exportación PNG** en 16:9, 4:5, 1:1 o historia de Instagram 9:16 (1080 × 1920, con franjas seguras de 250 px arriba y 320 px abajo), siempre con el ranking de variaciones (mayores aumentos y disminuciones, atípicos y contra Bogotá), fondo claro u oscuro, con título, unidades, escala, valor de Bogotá, fuente y notas de lectura.
- **Paletas seleccionables** para los años y para la variación, y versión optimizada para celular.

## Estructura del repositorio

| Ruta | Contenido |
|---|---|
| `index.html` | Página autónoma del visor (se genera con `build.sh`). |
| `data.json` | Los 723 indicadores: valores y CV por UPL y para Bogotá, en 2021 y 2025. |
| `fichas/p-01.jpg … p-40.jpg` | Páginas de las fichas de localidad 2025 de SDP (localidad *n* en las páginas 2*n*+1 y 2*n*+2). |
| `src/` | Piezas del visor: `head.html` (estilos), `body.html` (estructura y nota metodológica), `meta.js` (límites de las UPL simplificados y su cruce con localidades) y `app.js` (lógica). |
| `build.sh` | Ensambla `index.html` a partir de `src/`. |
| `scripts/` | Scripts de procesamiento en Python usados para leer los Excel de SDP y construir los datos (ver abajo). |

## Uso local

```bash
./build.sh                 # regenera index.html si cambias algo en src/
python3 -m http.server     # y abre http://localhost:8000
```

La página carga `data.json` con `fetch`, así que hay que servirla por HTTP: abrir el archivo directamente con doble clic no funciona.

## Publicación en GitHub Pages

En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`. GitHub Pages es gratuito en repositorios públicos.

## Procesamiento de datos

Los scripts de `scripts/` documentan cómo se construyeron los datos a partir de los cuadros publicados por SDP. Son scripts de trabajo, no un paquete:

1. `parse.py <archivo.xlsx> <salida.pkl>`: lee cada hoja «Tablas N» de un libro de SDP (título, código de pregunta, bloques por desagregación, valores y CV).
2. `build.py`: carga las salidas principales de 2021 y 2025 (`AB.pkl`) y normaliza textos.
3. `analyze.py`: empareja preguntas entre años (idénticas, recodificadas o con categorías distintas) → `rows.pkl`.
4. `adic.py`: carga los indicadores compuestos y variables adicionales → `adic.pkl`.
5. `prep.py`: arma las series por UPL y Bogotá con sus CV → `viz/vars.json`.
6. `finalize.py`: limpia nombres de tema y escribe `data.json` y `meta.js`.
6b. `addN.py`: añade a `data.json` el universo N de cada porcentaje (por UPL y Bogotá, 2021 y 2025), calculado como total ÷ (porcentaje ÷ 100) en los cuadros de salida, y la unidad (personas, hogares o viviendas).
6c. `addN2.py`: completa la cobertura: universo de la tasa de desempleo 2021 (fuerza laboral = TGP × PET) y universo de referencia de los promedios.
7. `mkxlsx.py`: genera el inventario y mapeo de comparabilidad en Excel.

Los límites de las UPL se descargaron de Datos Abiertos Bogotá, se simplificaron (Douglas–Peucker) y se codificaron en deltas; las fichas se rasterizaron desde el PDF de SDP con `pdftoppm -r 90`. Esos dos pasos se hicieron con comandos puntuales y su resultado está en `src/meta.js` y `fichas/`.

## Fuentes

- **Encuesta Multipropósito 2021**, DANE y SDP. Cuadros por UPL con CV: `20230913em2021_cruces_UPLconCV.xlsx` y `20230913em2021_adicionales_cruces_UPL_conCV.xlsx` (cálculos de SDP, Dirección de Información y Estadísticas, 13 de septiembre de 2023); `20240527em2021_adicionales_cruces_cantidad_conCV.xlsx` (cálculo del 6 de octubre de 2023).
- **Encuesta Multipropósito 2025**, DANE y SDP: `20261026em2025_salida_encuesta_concv_vf_0.xlsx` (cálculo del 25 de octubre de 2026) y `20261022_variables_adicionales_concv_vf.xlsx`. **Cifras provisionales.**
- **Fichas de localidad 2025**, SDP (cifras preliminares).
- **Límites de las UPL** (Decreto 555 de 2021): conjunto *unidad-planeamiento-local-bogota-d-c* de [Datos Abiertos Bogotá](https://datosabiertos.bogota.gov.co/).
- Ficha técnica de la EM 2021: [catálogo de microdatos del DANE](https://microdatos.dane.gov.co/index.php/catalog/743) y [boletín técnico](https://www.dane.gov.co/files/investigaciones/multi/Boletin_EM_2021.pdf).

Los datos y las fichas pertenecen a sus productores (DANE, SDP y la Alcaldía de Bogotá) y se reproducen con fines de consulta y análisis, citando la fuente. Antes de reutilizarlos, revisa las condiciones de uso de cada portal.

## Licencia

El código del visor (`src/`, `build.sh`, `scripts/`) se publica bajo licencia MIT (ver `LICENSE`). Los datos y las fichas no están cubiertos por esa licencia: rigen las condiciones de sus fuentes.

## Nota metodológica

### 1. Fuentes
Encuesta Multipropósito (EM) de Bogotá, de la Secretaría Distrital de Planeación (SDP) y el DANE. Para 2021 se usaron los cuadros de salida por UPL con coeficiente de variación (cálculos del 13 de septiembre de 2023) y los indicadores compuestos por UPL. Para 2025 se usaron la salida general con CV (cálculos del 25 de octubre de 2026) y las variables adicionales con CV (22 de octubre de 2026). **Las cifras de 2025 son provisionales.** Las fichas de localidad son las de SDP 2025, también preliminares. El visor no recalcula nada desde microdatos: reproduce las cifras publicadas.

### 2. Unidad territorial
Se usan las 33 Unidades de Planeamiento Local (UPL) del Decreto 555 de 2021: 30 urbanas y 3 rurales (Sumapaz, Cuenca del Tunjuelo y Cerros Orientales). La UPL es la única desagregación publicada en ambos años: 2021 no trae localidades en la base principal, y 2025 agrega localidades y UTIEM, que no tienen par en 2021. Los límites vienen de Datos Abiertos Bogotá y se simplificaron solo para dibujarlos. Las localidades que cubre cada UPL se calcularon por superposición de áreas: se listan las que ocupan al menos el 3 % de la UPL y se resaltan las que ocupan al menos el 5 %.

### 2a. De dónde sale el dato UPL de 2021
Las UPL nacen con el POT (Decreto 555, diciembre de 2021), así que la EM 2021 no se diseñó ni se recolectó por UPL: según la ficha del DANE (catálogo de microdatos 743), su muestra se estratificó en 80 UPZ y 15 grupos de UPZ en la cabecera de Bogotá, y por localidad en la zona rural. Las tablas por UPL de 2021 son un **reprocesamiento posterior de los microdatos hecho por SDP**, con fecha de cálculo del 13 de septiembre de 2023 (los compuestos «cantidad», del 6 de octubre de 2023). Así lo indican los cuadros: «Fuente: DANE y SDP… Cálculos: SDP-Dirección de Información y Estadísticas». SDP pide precaución con Cuenca del Tunjuelo, Cerros Orientales y Torca porque «tienen una menor correspondencia con las UPZ de la encuesta». Eso sugiere que cada hogar se asignó a una UPL según su UPZ de muestra, y que en esas tres UPL los límites no coinciden bien con las UPZ. Ni los archivos ni la documentación pública revisada del DANE describen ese procedimiento, así que conviene confirmarlo con SDP.
Esto tiene tres consecuencias. Primero, en 2021 la UPL es un **dominio no planeado**: el número de hogares por UPL no se controló en el diseño y los factores de expansión siguen calibrados a las proyecciones por localidad y UPZ (Censo 2018), no por UPL. Por eso cabe esperar CV más altos que en las localidades, sobre todo en las UPL con pocos hogares en la muestra. Segundo, el CV de SDP (método de conglomerado último) mide el error de muestreo, pero no el error de asignar a una UPL una UPZ que en realidad cae en dos; ese sesgo puede pesar justo en las tres UPL señaladas. Tercero, en la zona rural de 2021 se hizo censo en seis de las ocho localidades con ruralidad y no hay CV, así que en las UPL rurales la prueba de significancia queda incompleta. En 2025, en cambio, la salida trae UPL urbanas y rurales y UTIEM como desagregaciones propias, lo que apunta a un diseño que ya considera las UPL. Esa asimetría también entra en la comparación.

### 3. Comparabilidad
De 861 preguntas en 2021 y 783 en 2025, 686 son comparables: 643 idénticas, 9 recodificadas con el mismo concepto y 34 con categorías distintas, de las que solo se muestran las categorías comunes. El visor reúne 723 indicadores entre preguntas, indicadores compuestos y 37 componentes de gasto del hogar. Quedan fuera 175 preguntas que solo existen en 2021 y 97 que solo existen en 2025. 2025 no publica los agregados de gasto, por lo que solo se comparan componentes.

### 4. Variación entre años
En los porcentajes, la variación es la diferencia en **puntos porcentuales** (2025 menos 2021). En los montos en pesos se usa la **variación porcentual nominal**: las cifras están en pesos corrientes de cada año, así que el cambio incluye la inflación (para un cambio real hay que deflactar con el IPC). En los demás promedios se usa la diferencia simple. En el plano de variación, el azul indica que el valor baja y el rojo que sube; el color no dice si el cambio es bueno o malo.

### 5. Precisión (CV)
El coeficiente de variación (CV) mide el error de muestreo relativo de cada cifra. Siguiendo el criterio del DANE, un CV de hasta 15 % se considera aceptable, y por encima de ese valor la cifra es poco precisa. Esas cifras aparecen rayadas en los planos y en rojo en la tabla. Alrededor del 35 % de las cifras por UPL de 2025 y el 31 % de las de 2021 superan el 15 %. Torca, Sumapaz, Cuenca del Tunjuelo y Cerros Orientales son las UPL menos precisas, y SDP pide precaución con Torca, Cuenca del Tunjuelo y Cerros Orientales en 2021. Un 0 publicado sin CV se trata como dato faltante.

### 6. Prueba de significancia
Cada cambio se contrasta con z = 100·(b − a) / √((a·CVa)² + (b·CVb)²), con los CV en porcentaje. Si |z| ≥ 1,96, el cambio es significativo al 95 %. Es una aproximación: trata las dos muestras como independientes y no usa el diseño muestral completo. Además, con 33 UPL por indicador, cabe esperar uno o dos «cambios significativos» por puro azar. Sin CV en alguno de los años no se hace la prueba.

### 7. Escalas de color
Los planos de 2021 y 2025 comparten una misma escala de cinco clases, formada por los quintiles de todas las cifras de UPL de los dos años, de modo que un mismo color significa lo mismo en ambos. La variación usa una escala divergente simétrica centrada en cero. Sus cortes están en el 10 % y el 50 % del percentil 85 del cambio absoluto, y los cambios sin significancia pueden atenuarse.

### 8. Indicadores que piden cautela
La **tasa de desempleo de 2021** no se publica por UPL; se deriva como 1 − TO/TGP y por eso no tiene CV ni prueba. En 2025 la TD usa otros denominadores. En el **ingreso per cápita**, 2021 usa n_ingpcugaj8 y 2025 n_ingpcugaj13: hay que confirmar con SDP que el ajuste sea el mismo. La **pobreza monetaria** de 2021 corresponde a un año pospandemia. La **seguridad alimentaria** se midió con ELCSA en 2021 y con FIES en 2025, que son escalas distintas, así que no se compara. Los compuestos UPL de 2021 rotulan «No» como «NA»; en el visor eso ya está corregido.

### 9. Cruce de indicadores
El cruce compara promedios de UPL, es decir, es un análisis ecológico. Una correlación alta indica que las UPL con más X tienden a tener más (o menos) Y, pero **no que los mismos hogares o personas tengan ambas condiciones**; para eso se necesitan los microdatos. El mapa bivariado clasifica cada indicador en terciles de las UPL, y los cuadrantes comparan cada UPL con el valor de Bogotá. Con 33 observaciones, la correlación es sensible a valores extremos como Sumapaz: conviene leer también la de Spearman.

### 10. Números estimados
Cada porcentaje se acompaña del número de hogares, personas o viviendas al que equivale. El total de cada UPL (el universo) sale de los mismos cuadros de salida de cada año: N = total expandido ÷ (porcentaje ÷ 100), tomado de la categoría con mayor porcentaje para minimizar el redondeo. El número mostrado es **porcentaje × N ÷ 100** y se recalcula en cada consulta, para la categoría, la UPL y el año elegidos. Al venir de cifras expandidas, el número hereda el CV del porcentaje: si la cifra está rayada, el número también es poco preciso. La diferencia de números combina el cambio en el porcentaje y el crecimiento de la población, así que puede subir aunque el porcentaje baje. Los totales de 2025 son provisionales. En las variables laborales el universo es la población en edad de trabajar o la fuerza de trabajo, según el indicador. La tasa de desempleo de 2021 no se publica por UPL (§8): su universo es la fuerza laboral, calculada como TGP × población en edad de trabajar ÷ 100, y el número de desocupados resulta de aplicarle la tasa derivada. Los **promedios** (montos, horas, tiempos, conteos medios) no traen conteos en los cuadros de salida; para ellos se muestra el **universo de referencia** de su unidad (total de personas, hogares o viviendas de la UPL en ese año), que es un límite superior: el promedio puede referirse solo a un subgrupo, como las personas ocupadas o los hogares que pagan un servicio. Así, todos los indicadores, categorías y temas tienen su número.

### 11. Cambios destacados y atípicos
Sobre el plano de variación se marcan las tres UPL con mayor aumento (▲1 a ▲3) y las tres con mayor disminución (▼1 a ▼3), contando solo cambios significativos o sin prueba por falta de CV. Para detectar situaciones atípicas se compara el cambio de cada UPL con el de las demás mediante una **z robusta**: (cambio − mediana) ÷ (MAD × 1,4826), donde MAD es la mediana de las desviaciones absolutas. Se usa la mediana y no el promedio para que una sola UPL extrema no mueva la referencia. Una UPL es **atípica (!)** si su z robusta es de 2 o más en valor absoluto y el cambio no es «sin cambio significativo». Se marca **a contracorriente (⇄, trazo discontinuo)** la UPL cuyo cambio significativo va en sentido opuesto al de Bogotá. Ambas señales sugieren un factor propio de la UPL (endógeno) más que una tendencia de la ciudad, pero no lo prueban: un CV alto, un cambio en el marco muestral de 2021 (§2a) o pocos casos pueden producir el mismo patrón. Por eso se advierte cuando la cifra tiene CV > 15 %. Sin la zona rural activada, el cálculo usa solo las 30 UPL urbanas, y con menos de 8 UPL con dato no se calcula.


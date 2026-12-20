# Marvel Tracker 3.0

PWA instalable para seguir el catálogo Marvel. Películas y especiales tienen estado individual. Las series permiten seguimiento por episodio: Pendiente, En curso y Vista; progreso por temporada y serie; marcar una temporada completa o reiniciarla; buscar y filtrar episodios.

## Episodios
Al abrir una serie, la app consulta la API pública de TVmaze y busca una coincidencia exacta o muy próxima por título. Descarga sus episodios y los guarda en el dispositivo. Así, una vez descargados, se pueden consultar sin conexión. Si no encuentra una coincidencia fiable o no hay conexión, muestra un error y permite reintentar; no crea episodios ficticios. La cobertura de TVmaze puede variar para producciones antiguas, anime, webseries o títulos con nombres alternativos.

## Instalación
1. Descomprime el ZIP.
2. Publica el contenido de la carpeta en un alojamiento HTTPS (por ejemplo GitHub Pages).
3. Abre la URL en Chrome Android y usa «Añadir a pantalla de inicio» o «Instalar aplicación».

No abras `index.html` como archivo local: la carga del catálogo y la instalación PWA necesitan servirlo desde HTTP/HTTPS.

## Datos
El progreso se guarda en el almacenamiento local del navegador. Usa «Exportar copia» para respaldarlo y «Importar» para recuperarlo. Los datos de episodios descargados también se incluyen en la exportación.

## Privacidad y dependencias
No hay cuenta ni servidor propio. Al abrir una serie, el título se consulta a `api.tvmaze.com`; TVmaze puede registrar esa petición según sus propias condiciones. El resto del progreso se queda en el dispositivo salvo que exportes la copia.

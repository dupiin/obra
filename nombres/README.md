# Tocayos por provincia

Escribe un nombre y mira en el mapa cuántas personas se llaman así en cada provincia y municipio de España.

    cd nombres
    npm start        # http://localhost:3000 (Node 18 o posterior, sin dependencias)
    npm test

`server.mjs` sirve la página y consulta al INE; no se puede abrir `index.html` suelto ni alojarlo en un
servicio solo de archivos estáticos. `ine.mjs` envía el formulario público de https://www.ine.es/tnombres/
y lee la tabla: el INE no documenta una API, así que si cambia su web habrá que ajustar ese archivo.

En Vercel (directorio raíz `nombres`) la consulta la hace `api/nombre.mjs` en lugar de `server.mjs`.

`codigos.mjs` lista los municipios que admite el INE (censo 01/01/2025) y `public/muni/` guarda el mapa de cada
provincia (paquete es-atlas, datos del IGN). Si el INE añade municipios, hay que actualizar esa lista. La consulta
municipal tarda unos 12 segundos la primera vez que se busca un nombre; después queda guardada un día.

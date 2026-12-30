# Tocayos por provincia

Escribe un nombre y mira en el mapa cuántas personas se llaman así en cada provincia de España.

    cd nombres
    npm start        # http://localhost:3000 (Node 18 o posterior, sin dependencias)
    npm test

`server.mjs` sirve la página y consulta al INE; no se puede abrir `index.html` suelto ni alojarlo en un
servicio solo de archivos estáticos. `ine.mjs` envía el formulario público de https://www.ine.es/tnombres/
y lee la tabla: el INE no documenta una API, así que si cambia su web habrá que ajustar ese archivo.

En Vercel (directorio raíz `nombres`) la consulta la hace `api/nombre.mjs` en lugar de `server.mjs`.

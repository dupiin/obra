import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { limpiar, consultar, consultarMunicipios } from './ine.mjs';

const PORT = process.env.PORT || 3000;
const TIPOS = { html: 'text/html', js: 'text/javascript', json: 'application/json' };
const API = { '/api/nombre': consultar, '/api/municipios': consultarMunicipios };
// Los datos del INE cambian una vez al año: se guarda cada nombre un día.
const DIA = 864e5, MAX = 500, cache = new Map();

async function buscar(ruta, nombre) {
  const clave = ruta + nombre, c = cache.get(clave);
  if (c && Date.now() - c.t < DIA) return c.d;
  const d = await API[ruta](nombre);
  if (cache.size >= MAX) cache.delete(cache.keys().next().value);
  cache.set(clave, { t: Date.now(), d });
  return d;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, o) => {
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(o));
  };
  if (Object.hasOwn(API, url.pathname)) {
    const nombre = limpiar(url.searchParams.get('n') || '');
    if (!nombre) return json(400, { error: 'Escribe un nombre usando solo letras.' });
    try {
      return json(200, await buscar(url.pathname, nombre));
    } catch (e) {
      console.error(e);
      return json(502, { error: 'El INE no ha respondido. Prueba otra vez en un momento.' });
    }
  }
  const f = url.pathname === '/' ? '/index.html' : url.pathname;
  if (!/^\/(index\.html|mapa\.js|municipios\.json|muni\/\d\d\.json)$/.test(f)) { res.writeHead(404); return res.end('No encontrado'); }
  const datos = await readFile(new URL('./public' + f, import.meta.url)).catch(() => null);
  if (!datos) { res.writeHead(404); return res.end('No encontrado'); }
  res.writeHead(200, { 'content-type': TIPOS[f.split('.').pop()] + '; charset=utf-8' });
  res.end(datos);
});

server.listen(PORT, () => console.log(`http://localhost:${PORT}`));

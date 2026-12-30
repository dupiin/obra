import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { limpiar, consultar } from './ine.mjs';

const PORT = process.env.PORT || 3000;
const ESTATICOS = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/mapa.js': ['mapa.js', 'text/javascript; charset=utf-8'],
};
// Los datos del INE cambian una vez al año: se guarda cada nombre un día.
const DIA = 864e5, MAX = 500, cache = new Map();

async function buscar(nombre) {
  const c = cache.get(nombre);
  if (c && Date.now() - c.t < DIA) return c.d;
  const d = await consultar(nombre);
  if (cache.size >= MAX) cache.delete(cache.keys().next().value);
  cache.set(nombre, { t: Date.now(), d });
  return d;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, o) => {
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(o));
  };
  if (url.pathname === '/api/nombre') {
    const nombre = limpiar(url.searchParams.get('n') || '');
    if (!nombre) return json(400, { error: 'Escribe un nombre usando solo letras.' });
    try {
      return json(200, await buscar(nombre));
    } catch (e) {
      console.error(e);
      return json(502, { error: 'El INE no ha respondido. Prueba otra vez en un momento.' });
    }
  }
  const f = ESTATICOS[url.pathname];
  if (!f) { res.writeHead(404); return res.end('No encontrado'); }
  res.writeHead(200, { 'content-type': f[1] });
  res.end(await readFile(new URL('./public/' + f[0], import.meta.url)));
});

server.listen(PORT, () => console.log(`http://localhost:${PORT}`));

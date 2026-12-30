// La misma consulta que server.mjs, como función de Vercel.
import { limpiar, consultar } from '../ine.mjs';

export default async function (req, res) {
  const n = new URL(req.url, 'http://x').searchParams.get('n') || '';
  const nombre = limpiar(n);
  if (!nombre) return res.status(400).json({ error: 'Escribe un nombre usando solo letras.' });
  try {
    const d = await consultar(nombre);
    // Los datos cambian una vez al año: la CDN guarda cada nombre un día y así no se carga al INE.
    res.setHeader('cache-control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json(d);
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'El INE no ha respondido. Prueba otra vez en un momento.' });
  }
}

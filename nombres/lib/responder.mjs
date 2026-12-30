import { limpiar } from '../ine.mjs';

// Función de Vercel que responde a ?n=nombre con lo que devuelva la consulta.
export const responder = consulta => async (req, res) => {
  const nombre = limpiar(new URL(req.url, 'http://x').searchParams.get('n') || '');
  if (!nombre) return res.status(400).json({ error: 'Escribe un nombre usando solo letras.' });
  try {
    const d = await consulta(nombre);
    // Los datos cambian una vez al año: la CDN guarda cada nombre un día y así no se carga al INE.
    res.setHeader('cache-control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json(d);
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'El INE no ha respondido. Prueba otra vez en un momento.' });
  }
};

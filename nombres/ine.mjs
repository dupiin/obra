// Lee del INE cuántas personas se llaman de una manera en cada provincia.
// No hay API documentada: se envía el mismo formulario que https://www.ine.es/tnombres/
const URL_INE = 'https://www.ine.es/tnombres/formGeneralresult.do?vista=1';

// Rótulo de provincia en la tabla del INE -> código de provincia.
export const PROVINCIAS = {
  "Araba/Álava": '01',
  "Albacete": '02',
  "Alicante/Alacant": '03',
  "Almería": '04',
  "Ávila": '05',
  "Badajoz": '06',
  "Balears, Illes": '07',
  "Barcelona": '08',
  "Burgos": '09',
  "Cáceres": '10',
  "Cádiz": '11',
  "Castellón/Castelló": '12',
  "Ciudad Real": '13',
  "Córdoba": '14',
  "Coruña, A": '15',
  "Cuenca": '16',
  "Girona": '17',
  "Granada": '18',
  "Guadalajara": '19',
  "Gipuzkoa": '20',
  "Huelva": '21',
  "Huesca": '22',
  "Jaén": '23',
  "León": '24',
  "Lleida": '25',
  "Rioja, La": '26',
  "Lugo": '27',
  "Madrid": '28',
  "Málaga": '29',
  "Murcia": '30',
  "Navarra": '31',
  "Ourense": '32',
  "Asturias": '33',
  "Palencia": '34',
  "Palmas, Las": '35',
  "Pontevedra": '36',
  "Salamanca": '37',
  "Santa Cruz de Tenerife": '38',
  "Cantabria": '39',
  "Segovia": '40',
  "Sevilla": '41',
  "Soria": '42',
  "Tarragona": '43',
  "Teruel": '44',
  "Toledo": '45',
  "Valencia/València": '46',
  "Valladolid": '47',
  "Bizkaia": '48',
  "Zamora": '49',
  "Zaragoza": '50',
  "Ceuta": '51',
  "Melilla": '52',
};

// Mayúsculas y sin tildes, pero conservando la Ñ y la Ç. Devuelve '' si no parece un nombre.
export function limpiar(s) {
  const n = s.normalize('NFC').toUpperCase()
    .replace(/[^ÑÇ]/g, c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    .replace(/\s+/g, ' ').trim();
  return n.length <= 40 && /^[A-ZÑÇ][A-ZÑÇ '·.-]*$/.test(n) ? n : '';
}

const numero = s => Number(s.replace(/\./g, '').replace(',', '.'));

// Devuelve { total: {n, pm}, provincias: { codigo: {n, pm} } }, o null si el INE no publica el nombre.
export function leerTabla(html) {
  const tabla = html.match(/<table[^>]*id="resultados"[\s\S]*?<\/table>/)?.[0];
  if (!tabla) {
    if (html.includes('No existen habitantes')) return null;
    throw new Error('Respuesta del INE no reconocida');
  }
  const r = { total: null, provincias: {}, fecha: html.match(/a fecha (\d\d\/\d\d\/\d{4})/)?.[1] };
  for (const [fila] of tabla.split('<tbody>')[1].matchAll(/<tr[\s\S]*?<\/tr>/g)) {
    const [rotulo, n, pm] = fila.replace(/<!--[\s\S]*?-->/g, '')
      .match(/<t[hd][\s\S]*?<\/t[hd]>/g).map(c => c.replace(/<[^>]*>/g, '').trim());
    const v = { n: numero(n), pm: numero(pm) };
    if (!Number.isFinite(v.n) || !Number.isFinite(v.pm)) throw new Error('Cifra no reconocida en ' + rotulo);
    if (rotulo === 'Total') r.total = v;
    else if (PROVINCIAS[rotulo]) r.provincias[PROVINCIAS[rotulo]] = v;
    else throw new Error('Provincia desconocida: ' + rotulo);
  }
  if (!r.total) throw new Error('Falta el total nacional');
  return r;
}

async function pedir(nombre, sexo) {
  const f = new URLSearchParams({ cmb6: sexo, cmb5: nombre, btnBuscar: 'Consultar' });
  for (const c of ['00', ...Object.values(PROVINCIAS)]) f.append('cmb3', c);
  const r = await fetch(URL_INE, { method: 'POST', body: f, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('El INE ha respondido ' + r.status);
  return leerTabla(await r.text());
}

export async function consultar(nombre) {
  const [h, m] = await Promise.all([pedir(nombre, '1'), pedir(nombre, '6')]);
  if (!h && !m) return { nombre, vacio: true };
  const provincias = {};
  for (const [s, t] of [['h', h], ['m', m]])
    for (const c in t?.provincias) (provincias[c] ??= {})[s] = t.provincias[c];
  return { nombre, fecha: (h ?? m).fecha, total: { h: h?.total.n ?? 0, m: m?.total.n ?? 0 }, provincias };
}

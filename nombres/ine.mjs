// Lee del INE cuántas personas se llaman de una manera en cada provincia o municipio.
// No hay API documentada: se envía el mismo formulario que https://www.ine.es/tnombres/
import { MUNICIPIOS } from './codigos.mjs';

const URL_INE = 'https://www.ine.es/tnombres/formGeneralresult.do?vista='; // 1: provincias, 5: municipios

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
const texto = s => s.replace(/<[^>]*>/g, '').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').trim();

// Filas [rótulo, {n: personas, pm: tanto por mil}] de la tabla, o null si el INE no publica el nombre.
function leerFilas(html) {
  const tabla = html.match(/<table[^>]*id="resultados"[\s\S]*?<\/table>/)?.[0];
  if (!tabla) {
    if (html.includes('No existen habitantes')) return null;
    throw new Error('Respuesta del INE no reconocida');
  }
  return [...tabla.split('<tbody>')[1].matchAll(/<tr[\s\S]*?<\/tr>/g)].map(([fila]) => {
    const [rotulo, n, pm] = fila.replace(/<!--[\s\S]*?-->/g, '').match(/<t[hd][\s\S]*?<\/t[hd]>/g).map(texto);
    const v = { n: numero(n), pm: numero(pm) };
    if (!Number.isFinite(v.n) || !Number.isFinite(v.pm)) throw new Error('Cifra no reconocida en ' + rotulo);
    return [rotulo, v];
  });
}

// Devuelve { total: {n, pm}, provincias: { codigo: {n, pm} }, fecha }, o null.
export function leerTabla(html) {
  const filas = leerFilas(html);
  if (!filas) return null;
  const r = { total: null, provincias: {}, fecha: html.match(/a fecha (\d\d\/\d\d\/\d{4})/)?.[1] };
  for (const [rotulo, v] of filas) {
    if (rotulo === 'Total') r.total = v;
    else if (PROVINCIAS[rotulo]) r.provincias[PROVINCIAS[rotulo]] = v;
    else throw new Error('Provincia desconocida: ' + rotulo);
  }
  if (!r.total) throw new Error('Falta el total nacional');
  return r;
}

// La tabla de municipios no dice la provincia y hay 11 pares de pueblos con el mismo nombre. Se distinguen
// por tamaño: habitantes aproximados de cada sexo. En todos los pares uno es al menos el triple que el otro.
const HOMONIMOS = {
  '06118': 100, '37279': 330, '10023': 412, '28015': 19000, '12033': 1750, '17030': 500, '15075': 8700,
  '31212': 60, '15080': 900, '24165': 139, '16135': 79, '35013': 4000, '17105': 170, '33037': 18200,
  '17197': 90, '46244': 45700, '28086': 4985, '43085': 140, '30019': 17700, '39021': 263, '39099': 1985, '49241': 120,
};

// Devuelve { codigo: {n, pm} }, o null.
export function leerMunicipios(html) {
  const filas = leerFilas(html);
  if (!filas) return null;
  const codigos = {}; // la propia respuesta trae el desplegable con código y nombre
  for (const [, c, rotulo] of html.matchAll(/<option\s+value="(\d{5})"[^>]*>\s*\d{5}([^<]*)/g)) (codigos[texto(rotulo)] ??= []).push(c);
  const r = {};
  for (const [rotulo, v] of filas) {
    const cs = codigos[rotulo];
    if (!cs) throw new Error('Municipio desconocido: ' + rotulo);
    const lejos = c => Math.abs(Math.log(v.n / v.pm * 1000 / HOMONIMOS[c]));
    if (cs.length > 1 && !cs.every(c => HOMONIMOS[c])) throw new Error('Municipio repetido: ' + rotulo);
    r[cs.length > 1 ? cs.filter(c => !r[c]).sort((a, b) => lejos(a) - lejos(b))[0] : cs[0]] = v;
  }
  return r;
}

async function pedir(vista, campo, codigos, nombre, sexo) {
  const f = new URLSearchParams({ cmb6: sexo, cmb5: nombre, btnBuscar: 'Consultar' });
  for (const c of codigos) f.append(campo, c);
  const r = await fetch(URL_INE + vista, { method: 'POST', body: f, signal: AbortSignal.timeout(50000) });
  if (!r.ok) throw new Error('El INE ha respondido ' + r.status);
  return r.text();
}

// { a: {h, m} } a partir de las tablas de hombres y de mujeres.
function juntar(h, m) {
  const r = {};
  for (const [s, t] of [['h', h], ['m', m]]) for (const c in t) (r[c] ??= {})[s] = t[c];
  return r;
}

export async function consultar(nombre) {
  const [h, m] = await Promise.all(['1', '6'].map(async s =>
    leerTabla(await pedir(1, 'cmb3', ['00', ...Object.values(PROVINCIAS)], nombre, s))));
  if (!h && !m) return { nombre, vacio: true };
  return { nombre, fecha: (h ?? m).fecha, total: { h: h?.total.n ?? 0, m: m?.total.n ?? 0 }, provincias: juntar(h?.provincias, m?.provincias) };
}

// El INE tarda unos 12 segundos por consulta, pida uno o todos los municipios: se piden todos a la vez.
export async function consultarMunicipios(nombre) {
  const [h, m] = await Promise.all(['1', '6'].map(async s => leerMunicipios(await pedir(5, 'cmb8', MUNICIPIOS, nombre, s))));
  return { nombre, municipios: juntar(h, m) };
}

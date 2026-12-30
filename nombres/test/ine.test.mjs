import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leerTabla, limpiar, PROVINCIAS } from '../ine.mjs';
// Tablas reales del INE para MARIA.
const leer = f => leerTabla(readFileSync(new URL(f, import.meta.url), 'utf8'));

test('lee las 52 provincias y el total', () => {
  const r = leer('maria-mujeres.html');
  assert.deepEqual(r.total, { n: 543083, pm: 21.69 });
  assert.deepEqual(r.provincias['02'], { n: 6045, pm: 31.059 });
  assert.equal(Object.keys(r.provincias).length, 52);
  assert.equal(Object.values(r.provincias).reduce((a, p) => a + p.n, 0), r.total.n);
});
test('las provincias que el INE oculta no aparecen', () => {
  const r = leer('maria-hombres.html');
  assert.deepEqual(Object.keys(r.provincias).sort(), ['08', '17', '25', '43', '46']);
});
test('distingue nombre no publicado de respuesta rota', () => {
  assert.equal(leerTabla('<p>No existen habitantes con el nombre consultado</p>'), null);
  assert.throws(() => leerTabla('<h1>Mantenimiento</h1>'));
});
test('limpia el nombre', () => {
  assert.equal(limpiar('  josé   maría '), 'JOSE MARIA');
  assert.equal(limpiar('Begoña'), 'BEGOÑA');
  assert.equal(limpiar('Begon\u0303a'), 'BEGOÑA');
  assert.equal(limpiar('<b>'), '');
  assert.equal(limpiar('1234'), '');
});
test('hay 52 códigos distintos', () => assert.equal(new Set(Object.values(PROVINCIAS)).size, 52));

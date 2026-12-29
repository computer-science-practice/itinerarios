import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conDatos, creditos, optativasElegidas, valida } from '../src/lib/progreso.js';

const grado = (mas = {}) => ({ plan: '2026', asignaturas: {}, elegidas: [], ...mas });
const plan = [{ id: 'a', tipo: 'optativa' }, { id: 'b', tipo: 'optativa' }, { id: 'c', tipo: 'optativa' }, { id: 'd', tipo: 'obligatoria' }];

test('el itinerario se conserva al guardar y cargar', () => {
	const p = { formato: 1, ultimo: null, grados: { x: grado({ itinerario: 'Computación' }) } };
	assert.equal(valida(JSON.parse(JSON.stringify(p))).grados.x.itinerario, 'Computación');
	assert.equal('itinerario' in valida({ formato: 1, grados: { x: grado({ itinerario: 3 }) } }).grados.x, false);
});
test('un grado con solo el itinerario elegido también se descarga', () => {
	assert.equal(conDatos(grado({ itinerario: 'Computación' })), true);
	assert.equal(conDatos(grado()), false);
});
test('las del itinerario cuentan como elegidas sin repetirse', () => {
	const g = grado({ elegidas: ['b'], asignaturas: { c: { estado: 'cursando', nombre: 'C' } } });
	assert.deepEqual(optativasElegidas(plan, g, ['a', 'b']).map((a) => a.id), ['a', 'b', 'c']);
	assert.deepEqual(optativasElegidas(plan, g, []).map((a) => a.id), ['b', 'c']);
});
test('con itinerario, sus créditos van aparte y las demás optativas solo llenan los libres', () => {
	const A = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, tipo: 'optativa', creditos: 6 }));
	const ap = (...ids) => grado({ asignaturas: Object.fromEntries(ids.map((id) => [id, { estado: 'aprobada', nombre: id }])) });
	const con = creditos(A, { total: 18, optativa: 18 }, ap('a', 'c', 'd'), ['a', 'b']);
	assert.deepEqual(con.tipos, { optativa: { hechos: 12, cursando: 0, plan: 6 }, itinerario: { hechos: 6, cursando: 0, plan: 12 } });
	assert.deepEqual([con.hechos, con.plan, con.sobran], [12, 18, 6]);
	const sin = creditos(A, { total: 18, optativa: 18 }, ap('a', 'c', 'd'));
	assert.deepEqual([sin.hechos, sin.sobran], [18, 0]);
});
test('las que se eligen en el itinerario llenan sus créditos y las de más cuentan como libres', () => {
	const A = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, tipo: 'optativa', creditos: 6 }));
	const g = grado({ asignaturas: { b: { estado: 'cursando', nombre: 'b' }, c: { estado: 'aprobada', nombre: 'c' }, d: { estado: 'aprobada', nombre: 'd' } } });
	const c = creditos(A, { total: 18, optativa: 18 }, g, ['a'], { ids: ['b', 'c', 'd'], creditos: 6 });
	assert.deepEqual(c.tipos, { optativa: { hechos: 6, cursando: 6, plan: 6 }, itinerario: { hechos: 6, cursando: 0, plan: 12 } });
	assert.deepEqual([c.hechos, c.plan, c.sobran], [12, 18, 0]);
});

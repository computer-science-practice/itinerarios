import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conDatos, optativasElegidas, valida } from '../src/lib/progreso.js';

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

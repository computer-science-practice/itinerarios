import assert from 'node:assert/strict';
import { test } from 'node:test';
import { huecos } from '../src/lib/progreso.js';

const plan = { 5: 6, 6: 6, 7: 6, 8: 12 };
const op = (semestre, creditos = 6) => ({ semestre, creditos });

test('sin elegir nada quedan todos los huecos', () => {
	assert.deepEqual(huecos(plan, [], 30), plan);
});
test('una elegida ocupa el hueco de su semestre', () => {
	assert.deepEqual(huecos(plan, [op(6)], 30), { 5: 6, 6: 0, 7: 6, 8: 12 });
});
test('si se elige de más en un semestre, sobra un hueco del último', () => {
	assert.deepEqual(huecos(plan, [op(5), op(5)], 30), { 5: 0, 6: 6, 7: 6, 8: 6 });
});
test('con todos los créditos elegidos no queda ningún hueco', () => {
	assert.deepEqual(huecos(plan, [op(5), op(5), op(8, 12), op(8)], 30), { 5: 0, 6: 0, 7: 0, 8: 0 });
});
test('las que no tienen semestre ocupan los huecos por orden', () => {
	assert.deepEqual(huecos({ 6: 24, 7: 30, 8: 18 }, [op(null), op(null, 24)], 72), { 6: 0, 7: 24, 8: 18 });
});

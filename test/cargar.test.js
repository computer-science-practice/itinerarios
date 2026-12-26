import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alCargar, vacio } from '../src/lib/progreso.js';

const g = (id) => ({ plan: '2026', asignaturas: id ? { [id]: { estado: 'aprobada', nombre: id } } : {}, elegidas: [] });
const archivo = (ultimo, grados) => ({ formato: 1, ultimo, grados });
const web = ['uoc', 'usal'];

test('se abre el último grado usado, si el archivo trae algo de él', () => {
	assert.deepEqual(alCargar(vacio(), archivo('usal', { uoc: g('a'), usal: g('b') }), web), { destino: 'usal', sustituye: false });
	assert.equal(alCargar(vacio(), archivo('usal', { uoc: g('a'), usal: g() }), web).destino, 'uoc');
	assert.equal(alCargar(vacio(), archivo(null, { uoc: g('a') }), web).destino, 'uoc');
});
test('si la universidad no está en la web, no se abre nada', () => {
	assert.equal(alCargar(vacio(), archivo('otra', { otra: g('a') }), web).destino, null);
});
test('solo se pregunta si el archivo va a sustituir marcas', () => {
	assert.equal(alCargar(archivo('uoc', { uoc: g('a') }), archivo('uoc', { uoc: g('b') }), web).sustituye, true);
	assert.equal(alCargar(archivo('uoc', { uoc: g() }), archivo('uoc', { uoc: g('b') }), web).sustituye, false);
	assert.equal(alCargar(archivo('usal', { usal: g('a') }), archivo('uoc', { uoc: g('b') }), web).sustituye, false);
});

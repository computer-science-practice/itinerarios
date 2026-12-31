import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { creditos, desaparecidas, faltan, lee, leeNota, media, paraDescargar, une, valida } from '../src/lib/progreso.js';

const plan = JSON.parse(readFileSync(new URL('../src/data/usal.json', import.meta.url), 'utf8'));
const A = plan.asignaturas;
const de = (id) => A.find((a) => a.id === id);
const grado = (marcas, elegidas = []) => ({
	plan: '',
	elegidas,
	asignaturas: Object.fromEntries(Object.entries(marcas).map(([id, m]) => [id, { estado: m === 'c' ? 'cursando' : 'aprobada', nombre: id, ...(typeof m === 'number' && { nota: m }) }])),
});

test('los créditos hechos y los de cursando se cuentan aparte', () => {
	const c = creditos(A, plan.creditos, grado({ 100: 'a', 101: 7, 110: 'a', 111: 'c' }));
	assert.deepEqual(c.tipos.basica, { hechos: 12, cursando: 0, plan: 60 });
	assert.deepEqual(c.tipos.obligatoria, { hechos: 6, cursando: 6, plan: 138 });
	assert.equal(c.hechos, 18);
	assert.equal(c.cursando, 6);
	assert.equal(c.plan, 240);
});

test('las optativas de más no suman al total', () => {
	const todas = Object.fromEntries(A.filter((a) => a.tipo === 'optativa').map((a) => [a.id, 'a']));
	const c = creditos(A, plan.creditos, grado(todas));
	assert.equal(c.tipos.optativa.hechos, 72);
	assert.equal(c.hechos, 30);
});

test('terminar el plan entero da 240', () => {
	const hechas = Object.fromEntries(A.filter((a) => a.tipo !== 'optativa').map((a) => [a.id, 'a']));
	const c = creditos(A, plan.creditos, grado({ ...hechas, 149: 'a', 143: 'a', 133: 'a', 136: 'a' }));
	assert.equal(c.hechos, 240);
});

test('la media se pondera por créditos y no cuenta las que no tienen nota', () => {
	assert.equal(media(A, grado({ 100: 'a' })), null);
	assert.equal(media(A, grado({ 100: 5, 101: 'a', 149: 8 })), (5 * 6 + 8 * 12) / 18);
});

test('avisa de las anteriores que faltan', () => {
	assert.deepEqual(faltan(de('131'), grado({ 114: 'a', 123: 'c' })).necesarias, ['119', '123', '127']);
	assert.deepEqual(faltan(de('107'), grado({})).recomendadas, ['102']);
	assert.deepEqual(faltan(de('107'), grado({ 102: 'c' })).recomendadas, ['102']);
	assert.deepEqual(faltan(de('107'), grado({ 102: 'a' })).recomendadas, []);
});

test('si se pueden llevar a la vez, vale con estar cursándola', () => {
	assert.deepEqual(faltan(de('105'), grado({ 100: 'c' })).recomendadas, []);
});

test('basta una y basta haberla cursado', () => {
	const a = { ...de('100'), requisitos: ['x', 'y', 'z'], bastaUna: ['x', 'y'], bastaCursada: ['z'] };
	assert.deepEqual(faltan(a, grado({ z: 'c' })), { necesarias: [], recomendadas: [], una: ['x', 'y'] });
	assert.deepEqual(faltan(a, grado({ y: 'a' })), { necesarias: ['z'], recomendadas: [], una: [] });
});

test('la nota va de 5 a 10, con coma o punto', () => {
	assert.equal(leeNota('7,5'), 7.5);
	assert.equal(leeNota(' 10 '), 10);
	assert.equal(leeNota(''), undefined);
	for (const mala of ['4,9', '11', 'siete', '7,555', '-6']) assert.equal(leeNota(mala), null, mala);
});

test('un archivo ajeno o roto no se acepta', () => {
	for (const malo of [null, '', '{', '[]', '{"formato":2,"grados":{}}', '{"formato":1}']) assert.equal(lee(malo), null);
});

test('de un archivo solo se queda lo que se entiende', () => {
	const p = valida(JSON.parse('{"formato":1,"ultimo":"usal","sobra":1,"grados":{"__proto__":{"asignaturas":{}},"usal":{"plan":"x","elegidas":["143",3,"143"],"asignaturas":{"100":{"estado":"aprobada","nota":12,"nombre":"Álgebra"},"101":{"estado":"suspendida"},"<b>":{"estado":"aprobada"},"102":{"estado":"cursando","nota":7,"nombre":"P"}}}}}'));
	assert.deepEqual(p, {
		formato: 1,
		ultimo: 'usal',
		grados: { usal: { plan: 'x', elegidas: ['143'], asignaturas: { 100: { estado: 'aprobada', nombre: 'Álgebra' }, 102: { estado: 'cursando', nombre: 'P' } } } },
	});
});

test('descargar y volver a cargar da lo mismo, y no toca los demás grados', () => {
	const mio = { formato: 1, ultimo: 'usal', grados: { usal: grado({ 100: 7.5, 101: 'c' }, ['143']), uned: grado({}) } };
	const archivo = lee(JSON.stringify(paraDescargar(mio)));
	assert.deepEqual(Object.keys(archivo.grados), ['usal']);
	assert.deepEqual(archivo.grados.usal, mio.grados.usal);
	const otro = { formato: 1, ultimo: 'uned', grados: { uned: grado({ 1: 'a' }), usal: grado({ 105: 'a' }) } };
	const junto = une(otro, archivo);
	assert.deepEqual(junto.grados, { uned: otro.grados.uned, usal: mio.grados.usal });
	assert.equal(junto.ultimo, 'uned');
});

test('avisa de las marcas que ya no están en el plan', () => {
	assert.deepEqual(desaparecidas(A, grado({ 100: 'a', 999: 'a' })), ['999']);
});

test('las fichas publicadas están completas', () => {
	const materias = JSON.parse(readFileSync(new URL('../src/data/materias.json', import.meta.url), 'utf8'));
	const carpeta = new URL('../src/data/', import.meta.url);
	for (const archivo of readdirSync(carpeta).filter((f) => f !== 'materias.json')) {
		const ficha = JSON.parse(readFileSync(new URL(archivo, carpeta), 'utf8'));
		assert.equal(ficha.siglas.toLowerCase() + '.json', archivo);
		const ids = new Set(ficha.asignaturas.map((a) => a.id));
		for (const a of ficha.asignaturas) {
			assert.ok(a.explicacion, `${archivo} ${a.nombre}`);
			assert.ok(['parte', 'completa', 'ninguna'].includes(a.cobertura), a.nombre);
			assert.equal('enPreparacion' in a, false);
			for (const x of [...a.requisitos, ...a.recomendadas, ...a.deducidas]) assert.ok(ids.has(x));
			for (const x of a.nuestras) assert.ok(materias[x], x);
			assert.equal(a.paraQue.length, a.nuestras.length > 1 ? a.nuestras.length : 0, `${a.id}: si hay varias, cada una dice para qué sirve`);
			// Una obligatoria sin semestre ni curso no saldría en el plan.
			assert.ok(a.tipo === 'optativa' || a.semestre || a.curso, `${archivo} ${a.nombre}`);
		}
	}
});

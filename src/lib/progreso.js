// @ts-check
// El progreso del estudiante: qué se guarda, cómo se cuentan los créditos y qué avisos salen.
// Son funciones sin página ni navegador, para poder probarlas (test/progreso.test.js).

/**
 * @typedef {'aprobada' | 'cursando'} Estado   Lo que no está marcado está pendiente y no se guarda.
 * @typedef {{ estado: Estado, nombre: string, nota?: number }} Marca
 * @typedef {{ plan: string, asignaturas: Record<string, Marca>, elegidas: string[], itinerario?: string }} Grado   `itinerario`: el nombre de la mención o itinerario; sin él, aún no se sabe.
 * @typedef {{ ids: string[], creditos: number }} AElegir   Las asignaturas entre las que un itinerario deja elegir y cuántos créditos.
 * @typedef {{ formato: number, ultimo: string | null, grados: Record<string, Grado> }} Progreso
 * @typedef {{ id: string, nombre: string, creditos: number, tipo: string, semestre?: number | null, requisitos: string[], recomendadas: string[],
 *   deducidas: string[], aLaVez: string[], bastaCursada: string[], bastaUna: string[], creditosMinimos: number | null }} Asignatura
 */

export const FORMATO = 1;
/** Clave de localStorage. Todo el dominio comparte almacenamiento, por eso lleva el nombre de la web. */
export const CLAVE = 'csp-itinerarios';

/** @returns {Progreso} */
export const vacio = () => ({ formato: FORMATO, ultimo: null, grados: {} });

/** @param {unknown} x @returns {x is Record<string, unknown>} */
const esObjeto = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Nombres que no pueden ser claves de un objeto sin riesgo. @param {string} k */
const claveValida = (k) => /^[\w.-]{1,40}$/.test(k) && !(k in Object.prototype);

/**
 * Comprueba un progreso guardado o cargado de un archivo y se queda solo con lo que entiende.
 * @param {unknown} dato
 * @returns {Progreso | null} null si no es un archivo de progreso
 */
export function valida(dato) {
	if (!esObjeto(dato) || dato.formato !== FORMATO || !esObjeto(dato.grados)) return null;
	const limpio = vacio();
	for (const [siglas, grado] of Object.entries(dato.grados)) {
		if (!claveValida(siglas) || !esObjeto(grado) || !esObjeto(grado.asignaturas)) continue;
		/** @type {Grado} */
		const g = { plan: typeof grado.plan === 'string' ? grado.plan.slice(0, 40) : '', asignaturas: {}, elegidas: [] };
		for (const [id, marca] of Object.entries(grado.asignaturas)) {
			if (!claveValida(id) || !esObjeto(marca) || (marca.estado !== 'aprobada' && marca.estado !== 'cursando')) continue;
			g.asignaturas[id] = { estado: marca.estado, nombre: typeof marca.nombre === 'string' ? marca.nombre.slice(0, 200) : id };
			if (marca.estado === 'aprobada' && typeof marca.nota === 'number' && marca.nota >= 5 && marca.nota <= 10) g.asignaturas[id].nota = marca.nota;
		}
		if (Array.isArray(grado.elegidas)) g.elegidas = [...new Set(grado.elegidas.filter((x) => typeof x === 'string' && claveValida(x)))];
		if (typeof grado.itinerario === 'string' && grado.itinerario !== '') g.itinerario = grado.itinerario.slice(0, 100);
		limpio.grados[siglas] = g;
	}
	if (typeof dato.ultimo === 'string' && claveValida(dato.ultimo)) limpio.ultimo = dato.ultimo;
	return limpio;
}

/** @param {string | null} texto @returns {Progreso | null} */
export function lee(texto) {
	try {
		return valida(JSON.parse(texto ?? ''));
	} catch {
		return null;
	}
}

/** Si hay algo que merezca guardarse o descargarse. @param {Grado | undefined} grado */
export const conDatos = (grado) => !!grado && (Object.keys(grado.asignaturas).length > 0 || grado.elegidas.length > 0 || !!grado.itinerario);

/** Lo que se descarga: solo los grados con algo marcado. @param {Progreso} p @returns {Progreso} */
export const paraDescargar = (p) => ({ ...p, grados: Object.fromEntries(Object.entries(p.grados).filter(([, g]) => conDatos(g))) });

/** Une un archivo cargado: sustituye los grados que trae y no toca los demás. @param {Progreso} actual @param {Progreso} cargado @returns {Progreso} */
export const une = (actual, cargado) => ({ ...actual, grados: { ...actual.grados, ...paraDescargar(cargado).grados } });

/** Lee una nota escrita a mano: de 5 a 10, con coma o punto. Vacía es `undefined`; si no vale, `null`. @param {string} texto */
export function leeNota(texto) {
	const t = texto.trim().replace(',', '.');
	if (t === '') return undefined;
	if (!/^\d{1,2}(\.\d{1,2})?$/.test(t)) return null;
	const n = Number(t);
	return n >= 5 && n <= 10 ? n : null;
}

/**
 * Créditos hechos y cursando, por tipo y en total. Los que pasan del mínimo del plan no cuentan para el total:
 * hacer una optativa de más no acerca al título.
 * Con un itinerario elegido, sus asignaturas se cuentan aparte (`itinerario`) y las demás optativas solo llenan los créditos
 * libres: las que pasen de ahí van en `sobran`.
 * @param {Asignatura[]} asignaturas @param {Record<string, number>} plan créditos de cada tipo @param {Grado} grado
 * @param {string[]} [delItinerario] las obligatorias del itinerario elegido
 * @param {AElegir} [aElegir] las que el itinerario deja elegir: llenan primero sus créditos y el resto cuenta como optativas libres
 */
export function creditos(asignaturas, plan, grado, delItinerario = [], aElegir = { ids: [], creditos: 0 }) {
	/** @type {Record<string, { hechos: number, cursando: number, plan: number }>} */
	const tipos = {};
	for (const [tipo, n] of Object.entries(plan)) if (tipo !== 'total') tipos[tipo] = { hechos: 0, cursando: 0, plan: n };
	if (delItinerario.length > 0) {
		const suyos = asignaturas.filter((a) => delItinerario.includes(a.id)).reduce((s, a) => s + a.creditos, 0) + aElegir.creditos;
		tipos.itinerario = { hechos: 0, cursando: 0, plan: suyos };
		tipos.optativa.plan -= suyos;
	}
	let porElegir = delItinerario.length > 0 ? aElegir.creditos : 0;
	for (const [estado, cuenta] of /** @type {const} */ ([['aprobada', 'hechos'], ['cursando', 'cursando']])) {
		for (const a of asignaturas) {
			if (grado.asignaturas[a.id]?.estado !== estado) continue;
			const suyos = aElegir.ids.includes(a.id) ? Math.min(porElegir, a.creditos) : 0;
			porElegir -= suyos;
			if (suyos > 0) tipos.itinerario[cuenta] += suyos;
			tipos[delItinerario.includes(a.id) ? 'itinerario' : a.tipo][cuenta] += a.creditos - suyos;
		}
	}
	const suma = (/** @type {(t: { hechos: number, cursando: number, plan: number }) => number} */ f) => Object.values(tipos).reduce((s, t) => s + f(t), 0);
	return { tipos, hechos: suma((t) => Math.min(t.hechos, t.plan)), cursando: suma((t) => t.cursando), plan: suma((t) => t.plan), sobran: suma((t) => Math.max(0, t.hechos - t.plan)) };
}

/** Media de las notas puestas, ponderada por créditos; null si no hay ninguna. @param {Asignatura[]} asignaturas @param {Grado} grado */
export function media(asignaturas, grado) {
	let puntos = 0;
	let peso = 0;
	for (const a of asignaturas) {
		const nota = grado.asignaturas[a.id]?.nota;
		if (nota === undefined) continue;
		puntos += nota * a.creditos;
		peso += a.creditos;
	}
	return peso === 0 ? null : puntos / peso;
}

/**
 * Qué asignaturas anteriores faltan. Si la guía deja llevarlas a la vez, o basta haberlas cursado, vale con estar cursándola.
 * @param {Asignatura} a @param {Grado} grado
 * @returns {{ necesarias: string[], recomendadas: string[], una: string[] }} `una`: basta con una de ellas y no hay ninguna
 */
export function faltan(a, grado) {
	const falta = (/** @type {string} */ id) => {
		const estado = grado.asignaturas[id]?.estado;
		return !(estado === 'aprobada' || (estado === 'cursando' && (a.aLaVez.includes(id) || a.bastaCursada.includes(id))));
	};
	const una = a.bastaUna.length > 0 && a.bastaUna.every(falta) ? a.bastaUna : [];
	return {
		necesarias: a.requisitos.filter((id) => !a.bastaUna.includes(id) && falta(id)),
		recomendadas: [...a.recomendadas, ...a.deducidas].filter(falta),
		una,
	};
}

/** Marcas de asignaturas que ya no están en el plan. @param {Asignatura[]} asignaturas @param {Grado} grado */
export function desaparecidas(asignaturas, grado) {
	const ids = new Set(asignaturas.map((a) => a.id));
	return Object.entries(grado.asignaturas)
		.filter(([id]) => !ids.has(id))
		.map(([, m]) => m.nombre);
}

/**
 * Créditos de optativas que quedan por elegir en cada semestre. Si se elige de más en uno, sobran huecos en los otros:
 * se quitan empezando por el último. Las que no tienen semestre fijo ocupan los huecos por orden, desde el primero.
 * @param {Record<string, number>} porSemestre @param {Asignatura[]} elegidas con su `semestre` @param {number} total
 * @returns {Record<string, number>}
 */
export function huecos(porSemestre, elegidas, total) {
	/** @type {Record<string, number>} */
	const quedan = {};
	for (const [s, n] of Object.entries(porSemestre)) {
		const puestos = elegidas.filter((a) => String(a.semestre) === s).reduce((c, a) => c + a.creditos, 0);
		quedan[s] = Math.max(0, n - puestos);
	}
	let sueltos = elegidas.filter((a) => !a.semestre).reduce((c, a) => c + a.creditos, 0);
	for (const s of Object.keys(quedan).sort((a, b) => Number(a) - Number(b))) {
		const ocupa = Math.min(sueltos, quedan[s]);
		quedan[s] -= ocupa;
		sueltos -= ocupa;
	}
	const faltanCreditos = Math.max(0, total - elegidas.reduce((c, a) => c + a.creditos, 0));
	let sobran = Object.values(quedan).reduce((c, n) => c + n, 0) - faltanCreditos;
	for (const s of Object.keys(quedan).sort((a, b) => Number(b) - Number(a))) {
		const quita = Math.min(Math.max(0, sobran), quedan[s]);
		quedan[s] -= quita;
		sobran -= quita;
	}
	return quedan;
}

/** Optativas que cuentan como elegidas: las que elige el estudiante, las marcadas y las obligatorias de su itinerario.
 * @param {Asignatura[]} asignaturas @param {Grado} grado @param {string[]} delItinerario @returns {Asignatura[]} */
export const optativasElegidas = (asignaturas, grado, delItinerario) =>
	asignaturas.filter((a) => a.tipo === 'optativa' && (grado.elegidas.includes(a.id) || !!grado.asignaturas[a.id] || delItinerario.includes(a.id)));

/**
 * Qué hacer con un archivo cargado: el grado que se abre (el último que se usó, si trae datos; si no, el primero conocido)
 * y si va a sustituir marcas que ya hay en el navegador.
 * @param {Progreso} actual @param {Progreso} cargado @param {string[]} conocidos siglas de las universidades de la web
 * @returns {{ destino: string | null, sustituye: boolean }}
 */
export function alCargar(actual, cargado, conocidos) {
	const trae = Object.keys(paraDescargar(cargado).grados);
	const abribles = trae.filter((s) => conocidos.includes(s));
	const destino = cargado.ultimo !== null && abribles.includes(cargado.ultimo) ? cargado.ultimo : (abribles[0] ?? null);
	return { destino, sustituye: trae.some((s) => conDatos(actual.grados[s])) };
}

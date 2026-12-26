// @ts-nocheck
// La página de un plan: pinta el progreso guardado y responde a las casillas, los detalles y los botones.
// Todo lo que se calcula está en lib/progreso.js.
import { CLAVE, conDatos, creditos, desaparecidas, faltan, huecos, lee, leeNota, media, optativasElegidas, paraDescargar, une, vacio } from '../lib/progreso.js';

const $ = (/** @type {string} */ s, raiz = document) => raiz.querySelector(s);
const $$ = (/** @type {string} */ s, raiz = document) => [...raiz.querySelectorAll(s)];
const datos = JSON.parse($('#datos').textContent);
const { siglas, asignaturas, t } = datos;
const porId = Object.fromEntries(asignaturas.map((a) => [a.id, a]));
const num = (n, dec = 1) => String(Math.round(n * 10 ** dec) / 10 ** dec).replace('.', ',');
const mensaje = (texto) => ($('#mensaje').textContent = texto);

let progreso = vacio();
/** Notas de esta visita: si se quita la marca sin querer y se vuelve a poner, la nota no se pierde. */
const notas = new Map();

function grado() {
	return (progreso.grados[siglas] ??= { plan: datos.plan, asignaturas: {}, elegidas: [] });
}
function carga() {
	try {
		progreso = lee(localStorage.getItem(CLAVE)) ?? vacio();
	} catch {
		mensaje(t.data.noStorage);
	}
}
function guarda() {
	grado().plan = datos.plan;
	try {
		localStorage.setItem(CLAVE, JSON.stringify(progreso));
	} catch {
		mensaje(t.data.noStorage);
	}
}

/** Con un itinerario elegido, las demás optativas empiezan plegadas. */
function pliega() {
	const otras = $('#otras');
	if (otras) otras.open = delItinerario().length === 0;
}
/** Las asignaturas obligatorias del itinerario elegido. */
const delItinerario = () => (Object.hasOwn(datos.itinerarios, grado().itinerario ?? '') ? datos.itinerarios[grado().itinerario] : []);
const elegida = (id) => grado().elegidas.includes(id) || !!grado().asignaturas[id] || delItinerario().includes(id);

function ponEstado(id, estado) {
	const g = grado();
	const antes = g.asignaturas[id];
	if (antes?.nota !== undefined) notas.set(id, antes.nota);
	if (estado === '') {
		delete g.asignaturas[id];
	} else {
		g.asignaturas[id] = { estado, nombre: porId[id].nombre };
		if (estado === 'aprobada' && notas.has(id)) g.asignaturas[id].nota = notas.get(id);
		if (porId[id].tipo === 'optativa' && !g.elegidas.includes(id)) g.elegidas.push(id);
	}
	guarda();
	pinta();
}
function ponElegida(id, si) {
	const g = grado();
	g.elegidas = g.elegidas.filter((x) => x !== id);
	if (si) g.elegidas.push(id);
	guarda();
	pinta();
}

function marca(id) {
	const m = grado().asignaturas[id];
	if (!m) return '';
	return m.estado === 'cursando' ? t.detail.studying : m.nota === undefined ? t.detail.approved : `${t.detail.approved}: ${num(m.nota, 2)}`;
}

function pintaCreditos() {
	const c = creditos(asignaturas, datos.creditos, grado(), delItinerario());
	$('#hechos').textContent = num(c.hechos);
	$('#barra').value = c.hechos;
	const m = media(asignaturas, grado());
	const partes = [c.hechos >= c.plan ? t.credits.leftNone : `${t.credits.left} ${num(c.plan - c.hechos)} ${t.credits.credits}`];
	if (c.cursando > 0) partes.push(`${t.credits.studying} ${num(c.cursando)}`);
	if (m !== null) partes.push(`${t.credits.average} ${num(m, 2)}`);
	$('#resumen').textContent = `${partes.join(' · ')}.`;
	$('#media-nota').hidden = m === null;
	for (const el of $$('[data-tipo]')) {
		const tipo = c.tipos[el.dataset.tipo];
		const caja = el.closest('div');
		caja.hidden = !tipo;
		if (!tipo) continue;
		el.textContent = num(tipo.hechos);
		$('[data-plan]', caja).textContent = num(tipo.plan);
		if (el.dataset.tipo === 'optativa') $('dt', caja).textContent = c.tipos.itinerario ? t.credits.others : t.types.optativa.many;
	}
	const sobran = c.tipos.itinerario ? Math.max(0, c.tipos.optativa.hechos - c.tipos.optativa.plan) : 0;
	$('#sobran').hidden = sobran === 0;
	$('#sobran').textContent = sobran === 0 ? '' : t.credits.extra.replace('{n}', num(sobran));
}

function pintaOptativas() {
	const lista = $('#lista-optativas');
	if (!lista) return;
	const foco = document.activeElement;
	const optativas = asignaturas.filter((a) => a.tipo === 'optativa');
	for (const a of optativas) {
		const li = $(`.tarjeta[data-id="${a.id}"]`);
		const semestre = elegida(a.id) && a.semestre ? $(`.tarjetas[data-semestre="${a.semestre}"]`) : null;
		const destino = semestre ?? (elegida(a.id) ? $('#optativas-elegidas') : lista);
		if (li.parentElement !== destino) {
			// En el semestre, delante del hueco; en las listas, en el orden del plan.
			const siguiente = semestre ? $('.hueco', semestre) : $$('.tarjeta', destino).find((x) => optativas.findIndex((o) => o.id === x.dataset.id) > optativas.indexOf(a));
			destino.insertBefore(li, siguiente ?? null);
		}
		$('.elegir', li).hidden = elegida(a.id);
	}
	// Al mover una tarjeta el navegador suelta el foco: se devuelve a la misma asignatura.
	if (foco instanceof HTMLElement && foco !== document.activeElement && foco.isConnected) {
		(foco.hidden ? $('.nombre', foco.closest('.tarjeta')) : foco).focus();
	}
	const sueltas = $('#optativas-elegidas').children.length > 0;
	$('#t-elegidas').hidden = !sueltas;
	$('#otras').hidden = lista.children.length === 0;
	const titulo = delItinerario().length ? t.plan.electivesOutside : t.plan.electivesOthers;
	$('#otras summary').textContent = titulo.replace('{n}', String(lista.children.length));
	const elegidas = optativasElegidas(asignaturas, grado(), delItinerario());
	const quedan = huecos(datos.porSemestre, elegidas, datos.creditos.optativa);
	for (const el of $$('[data-hueco]')) {
		el.hidden = quedan[el.dataset.hueco] === 0;
		$('[data-n]', el).textContent = num(quedan[el.dataset.hueco]);
	}
	const falta = datos.creditos.optativa - elegidas.reduce((c, a) => c + a.creditos, 0);
	$('#ayuda-optativas').textContent = falta <= 0 ? t.plan.electivesDone : (optativas.some((a) => a.semestre) ? t.plan.electivesHelp : t.plan.electivesFree).replace('{n}', num(falta));
}

function pintaItinerario() {
	const select = $('#itinerario');
	if (!select) return;
	const suyas = delItinerario();
	select.value = suyas.length ? grado().itinerario : '';
	for (const li of $$('.tarjeta')) {
		const suya = $('[data-suya]', li);
		if (suya) suya.hidden = !suyas.includes(li.dataset.id);
	}
	const suman = suyas.reduce((c, id) => c + porId[id].creditos, 0);
	const libres = datos.creditos.optativa - suman;
	$('#libres-itinerario').textContent = suyas.length && libres > 0 ? t.track.free.replace('{a}', num(suman)).replace('{b}', num(libres)) : '';
}

function pintaDetalle(id) {
	const d = $(`#d-${CSS.escape(id)}`);
	const a = porId[id];
	const m = grado().asignaturas[id];
	for (const r of $$('[data-estado]', d)) r.checked = r.value === (m?.estado ?? '');
	$('[data-caja-nota]', d).hidden = m?.estado !== 'aprobada';
	const nota = $('[data-nota]', d);
	if (document.activeElement !== nota) {
		nota.value = m?.nota === undefined ? '' : num(m.nota, 2);
		errorNota(d, false);
	}
	const casilla = $('[data-elegida]', d);
	if (casilla) {
		casilla.checked = elegida(id);
		casilla.disabled = !!m || delItinerario().includes(id);
	}
	for (const li of $$('[data-rel]', d)) $('[data-marca]', li).textContent = marca(li.dataset.rel);

	// Se avisa de lo que falta al cursarla o darla por aprobada, pero nunca se impide marcarla.
	const f = faltan(a, grado());
	const nombres = (ids) => ids.map((x) => porId[x].nombre).join(', ');
	const avisos = [];
	if (m && f.necesarias.length) avisos.push(`${t.detail.missingRequired} ${nombres(f.necesarias)}.`);
	if (m && f.una.length) avisos.push(`${t.detail.missingOne} ${nombres(f.una)}.`);
	if (m?.estado === 'cursando' && f.recomendadas.length) avisos.push(`${t.detail.missingRecommended} ${nombres(f.recomendadas)}.`);
	const aviso = $('[data-falta]', d);
	aviso.textContent = avisos.join(' ');
	aviso.hidden = avisos.length === 0;
}
function errorNota(d, mal) {
	const nota = $('[data-nota]', d);
	nota.setAttribute('aria-invalid', String(mal));
	const ayuda = $('[data-ayuda-nota]', d);
	ayuda.textContent = mal ? t.detail.gradeBad : t.detail.gradeHelp;
	ayuda.classList.toggle('error', mal);
}

function pinta() {
	const g = grado();
	pintaOptativas();
	pintaItinerario();
	for (const li of $$('.tarjeta')) {
		const m = g.asignaturas[li.dataset.id];
		$('[data-casilla]', li).checked = m?.estado === 'aprobada';
		$('[data-marca]', li).textContent = m?.estado === 'aprobada' && m.nota === undefined ? '' : marca(li.dataset.id);
		li.dataset.estado = m?.estado ?? '';
	}
	pintaCreditos();
	const abierto = $('dialog.detalle[open]');
	if (abierto) pintaDetalle(abierto.id.slice(2));
	const idas = desaparecidas(asignaturas, g);
	$('#desaparecidas').hidden = idas.length === 0;
	$('#desaparecidas').textContent = idas.length ? `${t.data.gone} ${idas.join(', ')}.` : '';
}

// Detalle: panel a un lado si hay sitio, con las relacionadas resaltadas en el plan; si no, ventana.
const ancho = matchMedia('(min-width: 75rem)');
let origen = null;
function cierra() {
	const d = $('dialog.detalle[open]');
	if (d) d.close();
}
function abre(id, desde) {
	const anterior = $('dialog.detalle[open]');
	if (!anterior) origen = desde;
	// `cambiando` evita que cerrar el anterior devuelva el foco a la tarjeta.
	if (anterior) {
		anterior.dataset.cambiando = '';
		anterior.close();
	}
	const d = $(`#d-${CSS.escape(id)}`);
	if (ancho.matches) d.show();
	else d.showModal();
	d.scrollTop = 0;
	document.body.classList.toggle('con-panel', ancho.matches);
	pintaDetalle(id);
	const relacionadas = new Set($$('[data-rel]', d).map((x) => x.dataset.rel));
	for (const li of $$('.tarjeta')) {
		li.classList.toggle('abierta', li.dataset.id === id);
		li.classList.toggle('relacionada', relacionadas.has(li.dataset.id));
	}
	$('.cerrar', d).focus();
}
for (const d of $$('dialog.detalle')) {
	d.addEventListener('close', () => {
		if ('cambiando' in d.dataset) {
			delete d.dataset.cambiando;
			return;
		}
		if ($('dialog.detalle[open]')) return;
		document.body.classList.remove('con-panel');
		for (const li of $$('.abierta, .relacionada')) li.classList.remove('abierta', 'relacionada');
		origen?.focus();
	});
	// Pulsar fuera de la ventana la cierra.
	d.addEventListener('click', (e) => e.target === d && d.matches(':modal') && d.close());
}
ancho.addEventListener('change', cierra);

document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape' && !$('#confirmar').open && $('dialog.detalle[open]:not(:modal)')) cierra();
});
document.addEventListener('click', (e) => {
	// El hueco de una optativa lleva a la lista: si está plegada, se abre.
	if (e.target instanceof Element && e.target.closest('.hueco a')) $('#otras').open = true;
	const el = e.target instanceof Element ? e.target.closest('[data-abre], [data-cierra], [data-elige]') : null;
	if (!el) return;
	if ('abre' in el.dataset) abre(el.dataset.abre, el);
	else if ('cierra' in el.dataset) cierra();
	else ponElegida(el.closest('.tarjeta').dataset.id, true);
});
document.addEventListener('change', (e) => {
	const el = e.target;
	if (el.matches('#itinerario')) {
		if (el.value) grado().itinerario = el.value;
		else delete grado().itinerario;
		guarda();
		pinta();
		return pliega();
	}
	if (el.matches('[data-casilla]')) return ponEstado(el.closest('.tarjeta').dataset.id, el.checked ? 'aprobada' : '');
	const d = el.closest('dialog.detalle');
	if (!d) return;
	const id = d.id.slice(2);
	if (el.matches('[data-estado]')) ponEstado(id, el.value);
	else if (el.matches('[data-elegida]')) ponElegida(id, el.checked);
	else if (el.matches('[data-nota]')) {
		const nota = leeNota(el.value);
		errorNota(d, nota === null);
		if (nota === null) return;
		notas.delete(id);
		const m = grado().asignaturas[id];
		if (nota === undefined) delete m.nota;
		else m.nota = nota;
		guarda();
		pinta();
	}
});

// Descargar, cargar y vaciar.
function pregunta(texto, lineas, boton) {
	const d = $('#confirmar');
	$('#pregunta').textContent = texto;
	$('#contenido-archivo').replaceChildren(
		...lineas.map((l) => Object.assign(document.createElement('li'), { textContent: l })),
	);
	$('#aceptar').textContent = boton;
	d.returnValue = 'no';
	d.showModal();
	return new Promise((listo) => d.addEventListener('close', () => listo(d.returnValue === 'si'), { once: true }));
}
$('#descargar').addEventListener('click', () => {
	const p = paraDescargar(progreso);
	if (Object.keys(p.grados).length === 0) return mensaje(t.data.nothing);
	const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, '\t')], { type: 'application/json' }));
	Object.assign(document.createElement('a'), { href: url, download: 'progreso-itinerarios.json' }).click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
	mensaje('');
});
$('#cargar').addEventListener('click', () => $('#archivo').click());
$('#archivo').addEventListener('change', async (e) => {
	const [archivo] = e.target.files;
	if (!archivo) return;
	const leido = archivo.size > 2_000_000 ? null : lee(await archivo.text());
	e.target.value = '';
	if (!leido) return mensaje(t.data.bad);
	const grados = Object.entries(paraDescargar(leido).grados);
	if (grados.length === 0) return mensaje(t.data.empty);
	const lineas = grados.map(([s, g]) => {
		const n = Object.values(g.asignaturas).filter((m) => m.estado === 'aprobada').length;
		return `${Object.hasOwn(datos.nombres, s) ? datos.nombres[s] : s.toUpperCase()}: ${n} ${t.data.loadApproved}`;
	});
	if (!(await pregunta(t.data.loadAsk, lineas, t.data.loadYes))) return;
	progreso = une(progreso, leido);
	notas.clear();
	guarda();
	pinta();
	pliega();
	mensaje(t.data.loaded);
});
$('#vaciar').addEventListener('click', async () => {
	if (!conDatos(grado())) return mensaje(t.data.nothing);
	if (!(await pregunta(t.data.clearAsk, [], t.data.clearYes))) return;
	delete progreso.grados[siglas];
	notas.clear();
	guarda();
	pinta();
	pliega();
	mensaje(t.data.cleared);
});

// Si se cambia en otra pestaña, esta se pone al día.
addEventListener('storage', (e) => {
	if (e.key !== CLAVE && e.key !== null) return;
	carga();
	pinta();
	pliega();
});

carga();
progreso.ultimo = siglas;
guarda();
pinta();
pliega();

// @ts-nocheck
// Página de inicio: cargar un archivo de progreso y entrar en la universidad que trae.
import { alCargar, CLAVE, lee, paraDescargar, une, vacio } from '../lib/progreso.js';
import { pregunta } from './pregunta.js';

const { destinos, nombres, t } = JSON.parse(document.querySelector('#datos').textContent);
const archivo = document.querySelector('#archivo');
const mensaje = (texto) => (document.querySelector('#mensaje').textContent = texto);

document.querySelector('#cargar').addEventListener('click', () => archivo.click());
archivo.addEventListener('change', async () => {
	const [elegido] = archivo.files;
	if (!elegido) return;
	mensaje('');
	const leido = elegido.size > 2_000_000 ? null : lee(await elegido.text());
	archivo.value = '';
	if (!leido) return mensaje(t.data.bad);
	const grados = Object.entries(paraDescargar(leido).grados);
	if (grados.length === 0) return mensaje(t.data.empty);
	try {
		const actual = lee(localStorage.getItem(CLAVE)) ?? vacio();
		const { destino, sustituye } = alCargar(actual, leido, Object.keys(destinos));
		if (destino === null) return mensaje(t.home.loadUnknown);
		if (sustituye) {
			const lineas = grados.map(([s, g]) => {
				const n = Object.values(g.asignaturas).filter((m) => m.estado === 'aprobada').length;
				return `${Object.hasOwn(nombres, s) ? nombres[s] : s.toUpperCase()}: ${n} ${t.data.loadApproved}`;
			});
			if (!(await pregunta(t.data.loadAsk, lineas, t.data.loadYes))) return;
		}
		localStorage.setItem(CLAVE, JSON.stringify({ ...une(actual, leido), ultimo: destino }));
		location.assign(destinos[destino]);
	} catch {
		mensaje(t.data.noStorage);
	}
});

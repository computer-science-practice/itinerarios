// @ts-nocheck
/**
 * Pide confirmación en la ventana de components/Confirmar.astro.
 * @param {string} texto @param {string[]} lineas @param {string} boton @returns {Promise<boolean>}
 */
export function pregunta(texto, lineas, boton) {
	const d = document.querySelector('#confirmar');
	d.querySelector('#pregunta').textContent = texto;
	d.querySelector('#detalle-pregunta').replaceChildren(
		...lineas.map((l) => Object.assign(document.createElement('li'), { textContent: l })),
	);
	d.querySelector('#aceptar').textContent = boton;
	d.returnValue = 'no';
	d.showModal();
	return new Promise((listo) => d.addEventListener('close', () => listo(d.returnValue === 'si'), { once: true }));
}

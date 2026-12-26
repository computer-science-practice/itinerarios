// @ts-check
// Tema claro, oscuro o el del sistema, con la misma clave que las asignaturas y la portada.
const KEY = 'starlight-theme';
const media = matchMedia('(prefers-color-scheme: light)');
const select = /** @type {HTMLSelectElement | null} */ (document.querySelector('.theme-select select'));
const load = () => {
	try {
		const v = localStorage.getItem(KEY);
		return v === 'light' || v === 'dark' ? v : 'auto';
	} catch {
		return 'auto';
	}
};
/** @param {string} theme */
const apply = (theme) => {
	document.documentElement.dataset.theme = theme === 'auto' ? (media.matches ? 'light' : 'dark') : theme;
	if (select) select.value = theme;
};
apply(load());
select?.addEventListener('change', () => {
	const theme = select.value;
	try {
		localStorage.setItem(KEY, theme === 'auto' ? '' : theme);
	} catch {
		// Sin almacenamiento, el tema dura lo que la página.
	}
	apply(theme);
});
media.addEventListener('change', () => load() === 'auto' && apply('auto'));

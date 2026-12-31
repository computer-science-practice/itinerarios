// Las fichas de las universidades terminadas. Las escribe `generadores/itinerarios`: no se tocan a mano.
import materiasJson from '../data/materias.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';

export type Lang = 'es' | 'en';
const textos = { es, en };
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const materias = materiasJson as Record<string, { es: string; en: string }>;

export interface Asignatura {
	id: string; nombre: string; creditos: number; tipo: 'basica' | 'obligatoria' | 'optativa' | 'tfg';
	semestre: number | null; anual: boolean; curso: number | null;
	requisitos: string[]; recomendadas: string[]; deducidas: string[]; aLaVez: string[]; bastaCursada: string[]; bastaUna: string[];
	creditosMinimos: number | null; bloques: ('basica' | 'obligatoria')[]; itinerarios: string[]; complementariaDe: string[]; nota: string | null; nuestras: string[]; paraQue: Record<Lang, string>[];
	cobertura: string; falta: string | null; explicacion: string; explicacionEn: string; faltaEn: string | null; notaEn: string | null; fuente: string | null;
}
export interface Ficha {
	universidad: string; siglas: string; conSiglas: boolean; titulo: string; modalidad: string; fuente: string; consultado: string;
	creditos: Record<'total' | Asignatura['tipo'], number>; publicaRelaciones: boolean; optativasPorSemestre: Record<string, number>;
	itinerarios: null | { nombre: string; obligatorio: boolean; creditos: number; incluyeTrabajoFinal: boolean; lista: { nombre: string; creditosObligatorios: number; asignaturas: string[]; complementarias: string[]; creditosComplementarias: number }[] };
	/** Prácticas que valen como optativas sin ser una asignatura del plan. */
	plan?: number; cursosImplantados?: number[];
	practicasExternas?: { maximo: number; creditosMinimos: number };
	asignaturas: Asignatura[];
}

const archivos = import.meta.glob<Ficha>('../data/*.json', { eager: true, import: 'default' });
export const fichas = Object.entries(archivos)
	.filter(([ruta]) => !ruta.endsWith('/materias.json'))
	.map(([, ficha]) => ficha)
	.sort((a, b) => a.universidad.localeCompare(b.universidad, 'es'));

/** El nombre de la universidad, con las siglas detrás si se la conoce más por ellas. */
export const nombre = (f: Ficha) => (f.conSiglas ? `${f.universidad} (${f.siglas})` : f.universidad);

/** Ruta de una página en un idioma: el español va en la raíz y el inglés en `en/`. `pagina` es '' (inicio) o 'usal/'. */
export const rutaDe = (lang: Lang, pagina = '') => `${base}${lang === 'es' ? '' : 'en/'}${pagina}`;

/** Lo que depende del idioma: los textos y la forma de escribir fechas, números y relaciones. */
export function para(lang: Lang) {
	const t = textos[lang];
	/** Cómo llama la universidad a sus grupos de optativas: itinerario, mención, especialidad o rama. */
	const grupo = (f: Ficha) => t.track.names[(f.itinerarios?.nombre ?? 'Itinerario') as keyof typeof t.track.names];
	const ruta = (f: Ficha) => rutaDe(lang, `${f.siglas.toLowerCase()}/`);
	/** Fecha escrita como en el resto de la web: "26 dic. 2026" y "26 Dec 2026". */
	const fecha = (iso: string) => {
		const [a, m, d] = iso.split('-').map(Number);
		const meses = {
			es: ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'],
			en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
		};
		return `${d} ${meses[lang][m - 1]} ${a}`;
	};
	const decimal = lang === 'es' ? ',' : '.';
	const numero = (n: number) => String(n).replace('.', decimal);
	/** "Todas las básicas y las obligatorias", para las guías que aconsejan tener superado un bloque entero. */
	const bloques = (a: Asignatura) => t.detail.blocks.replace('{x}', a.bloques.map((b) => t.types[b].many.toLowerCase()).join(t.detail.blocksJoin));
	/** Las anteriores en una línea para la tarjeta: primero las necesarias, dos como mucho. */
	const lineaAntes = (a: Asignatura, f: Ficha) => {
		const de = (id: string) => f.asignaturas.find((x) => x.id === id)!.nombre;
		const todas = [
			...a.requisitos.map((id) => `${de(id)} (${t.plan.beforeRequired})`),
			...(a.bloques.length ? [bloques(a).toLowerCase()] : []),
			...[...a.recomendadas, ...a.deducidas].map(de),
		];
		if (todas.length === 0) return null;
		if (todas.length <= 2) return `${t.plan.before} ${todas.join(', ')}`;
		return `${t.plan.before} ${todas.slice(0, 2).join(', ')} ${todas.length === 3 ? t.plan.beforeOneMore : t.plan.beforeMore.replace('{n}', String(todas.length - 2))}`;
	};
	/** Los textos propios de una asignatura. */
	const propios = (a: Asignatura) => (lang === 'es' ? a : { explicacion: a.explicacionEn, falta: a.faltaEn, nota: a.notaEn });
	/** Los nombres oficiales están en español: en la página inglesa se marcan para que los lectores de pantalla los lean bien. */
	const oficial = lang === 'es' ? undefined : 'es';
	return { t, grupo, ruta, fecha, decimal, numero, bloques, lineaAntes, propios, oficial, modalidad: (f: Ficha) => t.modes[f.modalidad as keyof typeof t.modes] };
}

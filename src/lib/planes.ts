// Las fichas de las universidades terminadas. Las escribe `generadores/itinerarios`: no se tocan a mano.
import materiasJson from '../data/materias.json';
import es from '../i18n/es.json';

export const t = es;
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const materias = materiasJson as Record<string, { es: string; en: string }>;

export interface Asignatura {
	id: string; nombre: string; creditos: number; tipo: 'basica' | 'obligatoria' | 'optativa' | 'tfg';
	semestre: number | null; anual: boolean; curso: number | null;
	requisitos: string[]; recomendadas: string[]; deducidas: string[]; aLaVez: string[]; bastaCursada: string[]; bastaUna: string[];
	creditosMinimos: number | null; bloques: ('basica' | 'obligatoria')[]; itinerarios: string[]; nota: string | null; nuestras: string[];
	cobertura: string; falta: string | null; explicacion: string; fuente: string | null;
}
export interface Ficha {
	universidad: string; siglas: string; conSiglas: boolean; titulo: string; modalidad: string; fuente: string; consultado: string;
	creditos: Record<'total' | Asignatura['tipo'], number>; publicaRelaciones: boolean; optativasPorSemestre: Record<string, number>;
	itinerarios: null | { nombre: string; obligatorio: boolean; creditos: number; incluyeTrabajoFinal: boolean; lista: { nombre: string; creditosObligatorios: number; asignaturas: string[] }[] };
	asignaturas: Asignatura[];
}

const archivos = import.meta.glob<Ficha>('../data/*.json', { eager: true, import: 'default' });
export const fichas = Object.entries(archivos)
	.filter(([ruta]) => !ruta.endsWith('/materias.json'))
	.map(([, ficha]) => ficha)
	.sort((a, b) => a.universidad.localeCompare(b.universidad, 'es'));

/** Cómo llama la universidad a sus grupos de optativas: itinerario o mención. */
export const grupo = (f: Ficha) => t.track.names[(f.itinerarios?.nombre ?? 'Itinerario') as keyof typeof t.track.names];
/** El nombre de la universidad, con las siglas detrás si se la conoce más por ellas. */
export const nombre = (f: Ficha) => (f.conSiglas ? `${f.universidad} (${f.siglas})` : f.universidad);
export const ruta = (f: Ficha) => `${base}${f.siglas.toLowerCase()}/`;
/** Fecha escrita como en el resto de la web: "26 dic. 2026". */
export const fecha = (iso: string) => {
	const [a, m, d] = iso.split('-').map(Number);
	return `${d} ${['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'][m - 1]} ${a}`;
};
export const numero = (n: number) => String(n).replace('.', ',');
/** "las básicas y las obligatorias", para las guías que aconsejan tener superado un bloque entero. */
export const bloques = (a: Asignatura) => t.detail.blocks.replace('{x}', a.bloques.map((b) => t.types[b].many.toLowerCase()).join(' y las '));
/** Las anteriores en una línea para la tarjeta: primero las necesarias, dos como mucho. */
export function lineaAntes(a: Asignatura, f: Ficha) {
	const nombre = (id: string) => f.asignaturas.find((x) => x.id === id)!.nombre;
	const todas = [
		...a.requisitos.map((id) => `${nombre(id)} (${t.plan.beforeRequired})`),
		...(a.bloques.length ? [bloques(a).toLowerCase()] : []),
		...[...a.recomendadas, ...a.deducidas].map(nombre),
	];
	if (todas.length === 0) return null;
	if (todas.length <= 2) return `${t.plan.before} ${todas.join(', ')}`;
	return `${t.plan.before} ${todas.slice(0, 2).join(', ')} ${todas.length === 3 ? t.plan.beforeOneMore : t.plan.beforeMore.replace('{n}', String(todas.length - 2))}`;
}

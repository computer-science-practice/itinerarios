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
	creditosMinimos: number | null; nota: string | null; nuestras: string[]; enPreparacion: boolean;
	cobertura: string; falta: string | null; explicacion: string; fuente: string | null;
}
export interface Ficha {
	universidad: string; siglas: string; titulo: string; modalidad: string; fuente: string; consultado: string;
	creditos: Record<'total' | Asignatura['tipo'], number>; publicaRelaciones: boolean; optativasPorSemestre: Record<string, number>;
	asignaturas: Asignatura[];
}

const archivos = import.meta.glob<Ficha>('../data/*.json', { eager: true, import: 'default' });
export const fichas = Object.entries(archivos)
	.filter(([ruta]) => !ruta.endsWith('/materias.json'))
	.map(([, ficha]) => ficha)
	.sort((a, b) => a.universidad.localeCompare(b.universidad, 'es'));

export const ruta = (f: Ficha) => `${base}${f.siglas.toLowerCase()}/`;
/** Fecha escrita como en el resto de la web: "26 dic. 2026". */
export const fecha = (iso: string) => {
	const [a, m, d] = iso.split('-').map(Number);
	return `${d} ${['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'][m - 1]} ${a}`;
};
export const numero = (n: number) => String(n).replace('.', ',');

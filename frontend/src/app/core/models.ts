export type Rol = 'ESTUDIANTE' | 'DOCENTE' | 'ADMIN';
export type EstadoSesion = 'PROGRAMADA' | 'ABIERTA' | 'CERRADA';
export type TipoSesion = 'CLASE' | 'EVENTO';
export type EstadoFila = 'PRESENTE' | 'TARDANZA' | 'PENDIENTE' | 'FALTA';

export interface Usuario { id: number; codigo: string; nombres: string; apellidos: string; email: string; rol: Rol; activo: boolean; }
export interface AuthResponse { token: string; usuario: Usuario; }
export interface Curso { id: number; codigo: string; nombre: string; descripcion: string | null; docente: string; totalEstudiantes: number; }
export interface CursoDetalle { curso: Curso; estudiantes: Usuario[]; }
export interface MatriculaResultado { agregados: number; noEncontrados: string[]; omitidos: string[]; }
export interface Sesion {
  id: number; titulo: string; tipo: TipoSesion; cursoId: number | null; cursoNombre: string | null; lugar: string | null;
  fechaInicio: string; toleranciaMinutos: number; intervaloQrSegundos: number; estado: EstadoSesion; creador: string;
}
export interface Qr { token: string; segundosRestantes: number; intervalo: number; }
export interface Fila { usuarioId: number; codigo: string; nombre: string; estado: EstadoFila; fechaHora: string | null; metodo: 'QR' | 'MANUAL' | null; }
export interface Resumen { esperados: number; presentes: number; tardanzas: number; ausentes: number; porcentaje: number; }
export interface Live { sesion: Sesion; resumen: Resumen; filas: Fila[]; qr: Qr | null; }
export interface RegistroResultado { yaRegistrado: boolean; estado: 'PRESENTE' | 'TARDANZA'; fechaHora: string; sesion: string; curso: string | null; mensaje: string; }
export interface MiAsistencia { id: number; sesion: string; tipo: TipoSesion; curso: string | null; fechaSesion: string; fechaHora: string; estado: 'PRESENTE' | 'TARDANZA'; metodo: 'QR' | 'MANUAL'; }
export interface Dashboard { cursos: number; sesiones: number; sesionesAbiertas: number; presentes: number; tardanzas: number; faltas: number; usuarios: number; porcentaje: number; recientes: Sesion[]; }

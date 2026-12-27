import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AuthResponse, Curso, CursoDetalle, Dashboard, Live, MatriculaResultado, MiAsistencia, RegistroResultado, Sesion, Usuario
} from './models';

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);
  private base = '/api';

  // auth
  login(email: string, password: string) { return this.http.post<AuthResponse>(`${this.base}/auth/login`, { email, password }); }
  registro(b: { codigo: string; nombres: string; apellidos: string; email: string; password: string }) {
    return this.http.post<AuthResponse>(`${this.base}/auth/registro`, b);
  }

  // dashboard
  dashboard() { return this.http.get<Dashboard>(`${this.base}/dashboard`); }

  // cursos
  cursos() { return this.http.get<Curso[]>(`${this.base}/cursos`); }
  crearCurso(b: { codigo: string; nombre: string; descripcion: string }) { return this.http.post<Curso>(`${this.base}/cursos`, b); }
  curso(id: number) { return this.http.get<CursoDetalle>(`${this.base}/cursos/${id}`); }
  matricular(id: number, identificadores: string) {
    return this.http.post<MatriculaResultado>(`${this.base}/cursos/${id}/estudiantes`, { identificadores });
  }
  quitarEstudiante(cursoId: number, usuarioId: number) { return this.http.delete<void>(`${this.base}/cursos/${cursoId}/estudiantes/${usuarioId}`); }

  // sesiones
  sesiones() { return this.http.get<Sesion[]>(`${this.base}/sesiones`); }
  crearSesion(b: unknown) { return this.http.post<Sesion>(`${this.base}/sesiones`, b); }
  abrir(id: number) { return this.http.post<Sesion>(`${this.base}/sesiones/${id}/abrir`, {}); }
  cerrar(id: number) { return this.http.post<Sesion>(`${this.base}/sesiones/${id}/cerrar`, {}); }
  live(id: number): Observable<Live> { return this.http.get<Live>(`${this.base}/sesiones/${id}/live`); }
  marcarManual(id: number, usuarioId: number, estado: 'PRESENTE' | 'TARDANZA') {
    return this.http.post<void>(`${this.base}/sesiones/${id}/manual`, { usuarioId, estado });
  }
  marcarManualPorCodigo(id: number, identificador: string) {
    return this.http.post<void>(`${this.base}/sesiones/${id}/manual`, { identificador, estado: 'PRESENTE' });
  }
  quitarAsistencia(id: number, usuarioId: number) { return this.http.delete<void>(`${this.base}/sesiones/${id}/asistencias/${usuarioId}`); }
  csv(id: number) { return this.http.get(`${this.base}/sesiones/${id}/reporte.csv`, { responseType: 'blob' }); }

  // asistencia
  registrar(sesionId: number, token: string) { return this.http.post<RegistroResultado>(`${this.base}/asistencia/registrar`, { sesionId, token }); }
  misAsistencias() { return this.http.get<MiAsistencia[]>(`${this.base}/asistencia/mis`); }

  // usuarios (admin)
  usuarios() { return this.http.get<Usuario[]>(`${this.base}/usuarios`); }
  crearUsuario(b: unknown) { return this.http.post<Usuario>(`${this.base}/usuarios`, b); }
  actualizarUsuario(id: number, b: unknown) { return this.http.put<Usuario>(`${this.base}/usuarios/${id}`, b); }
}

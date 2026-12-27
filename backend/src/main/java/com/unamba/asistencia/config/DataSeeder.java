package com.unamba.asistencia.config;

import com.unamba.asistencia.model.*;
import com.unamba.asistencia.repository.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Carga datos de demostración la primera vez que se ejecuta (si no hay usuarios). */
@Component
public class DataSeeder implements CommandLineRunner {
    private final UsuarioRepository usuarios;
    private final CursoRepository cursos;
    private final SesionRepository sesiones;
    private final AsistenciaRepository asistencias;
    private final PasswordEncoder encoder;

    public DataSeeder(UsuarioRepository usuarios, CursoRepository cursos, SesionRepository sesiones,
                      AsistenciaRepository asistencias, PasswordEncoder encoder) {
        this.usuarios = usuarios;
        this.cursos = cursos;
        this.sesiones = sesiones;
        this.asistencias = asistencias;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        if (usuarios.count() > 0) return;

        usuarios.save(new Usuario("ADM001", "Administrador", "del Sistema", "admin@example.com",
            encoder.encode("admin123"), Rol.ADMIN));
        Usuario docente = usuarios.save(new Usuario("DOC001", "Docente", "Demo", "docente@example.com",
            encoder.encode("docente123"), Rol.DOCENTE));

        String[][] est = {
            {"DEMO01", "Estudiante", "Demo 01", "estudiante01@example.com"},
            {"DEMO02", "Estudiante", "Demo 02", "estudiante02@example.com"},
            {"DEMO03", "Estudiante", "Demo 03", "estudiante03@example.com"},
            {"DEMO04", "Estudiante", "Demo 04", "estudiante04@example.com"},
            {"DEMO05", "Estudiante", "Demo 05", "estudiante05@example.com"},
            {"DEMO06", "Estudiante", "Demo 06", "estudiante06@example.com"},
            {"DEMO07", "Estudiante", "Demo 07", "estudiante07@example.com"},
            {"DEMO08", "Estudiante", "Demo 08", "estudiante08@example.com"},
            {"DEMO09", "Estudiante", "Demo 09", "estudiante09@example.com"},
            {"DEMO10", "Estudiante", "Demo 10", "estudiante10@example.com"},
            {"DEMO11", "Estudiante", "Demo 11", "estudiante11@example.com"},
            {"DEMO12", "Estudiante", "Demo 12", "estudiante12@example.com"},
        };
        String hash = encoder.encode("estudiante123");
        List<Usuario> alumnos = new ArrayList<>();
        for (String[] e : est) alumnos.add(usuarios.save(new Usuario(e[0], e[1], e[2], e[3], hash, Rol.ESTUDIANTE)));

        Curso curso = new Curso();
        curso.setCodigo("GPTI-701");
        curso.setNombre("Gerencia de Proyectos de Tecnologías de Información");
        curso.setDescripcion("Ingeniería Informática y de Sistemas - UNAMBA");
        curso.setDocente(docente);
        curso.getEstudiantes().addAll(alumnos);
        curso = cursos.save(curso);

        // Sesión pasada, ya cerrada, con asistencias de ejemplo
        Sesion s1 = nueva("Sesión 1: Introducción a la gestión de proyectos", TipoSesion.CLASE, curso, docente,
            "Aula 204", LocalDateTime.now().minusDays(1).withHour(8).withMinute(0).withSecond(0).withNano(0), EstadoSesion.CERRADA);
        for (int i = 0; i < alumnos.size() - 1; i++) {
            Asistencia a = new Asistencia();
            a.setSesion(s1);
            a.setUsuario(alumnos.get(i));
            boolean tarde = i % 5 == 4;
            a.setEstado(tarde ? EstadoAsistencia.TARDANZA : EstadoAsistencia.PRESENTE);
            a.setFechaHora(s1.getFechaInicio().plusMinutes(tarde ? 18 : 2 + i % 4));
            a.setMetodo(MetodoRegistro.QR);
            asistencias.save(a);
        }
        // Sesión de hoy, lista para abrir y probar el QR
        nueva("Sesión 2: Scrum y planificación de sprints", TipoSesion.CLASE, curso, docente,
            "Aula 204", LocalDateTime.now().withSecond(0).withNano(0), EstadoSesion.PROGRAMADA);
        // Evento abierto a cualquier usuario
        nueva("Semana de la Ingeniería Informática: Conferencia inaugural", TipoSesion.EVENTO, null, docente,
            "Auditorio central", LocalDateTime.now().plusDays(1).withHour(10).withMinute(0).withSecond(0).withNano(0),
            EstadoSesion.PROGRAMADA);
    }

    private Sesion nueva(String titulo, TipoSesion tipo, Curso curso, Usuario creador, String lugar,
                         LocalDateTime inicio, EstadoSesion estado) {
        Sesion s = new Sesion();
        s.setTitulo(titulo);
        s.setTipo(tipo);
        s.setCurso(curso);
        s.setCreador(creador);
        s.setLugar(lugar);
        s.setFechaInicio(inicio);
        s.setEstado(estado);
        s.setSecreto(UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
        return sesiones.save(s);
    }
}

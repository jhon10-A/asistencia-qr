package com.unamba.asistencia.service;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.dto.Mapper;
import com.unamba.asistencia.exception.ApiException;
import com.unamba.asistencia.model.*;
import com.unamba.asistencia.repository.*;
import com.unamba.asistencia.security.AuthUser;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SesionService {
    private final SesionRepository sesiones;
    private final CursoRepository cursos;
    private final UsuarioRepository usuarios;
    private final AsistenciaRepository asistencias;
    private final QrService qr;

    public SesionService(SesionRepository sesiones, CursoRepository cursos, UsuarioRepository usuarios,
                         AsistenciaRepository asistencias, QrService qr) {
        this.sesiones = sesiones;
        this.cursos = cursos;
        this.usuarios = usuarios;
        this.asistencias = asistencias;
        this.qr = qr;
    }

    @Transactional(readOnly = true)
    public List<SesionDto> listar(AuthUser au) {
        List<Sesion> lista = switch (au.rol()) {
            case ADMIN -> sesiones.findAllByOrderByFechaInicioDesc();
            case DOCENTE -> sesiones.findByCreadorIdOrderByFechaInicioDesc(au.id());
            case ESTUDIANTE -> sesiones.visiblesParaEstudiante(au.id(), TipoSesion.EVENTO);
        };
        return lista.stream().map(Mapper::sesion).toList();
    }

    @Transactional
    public SesionDto crear(AuthUser au, SesionRequest r) {
        Sesion s = new Sesion();
        s.setTitulo(r.titulo().trim());
        s.setTipo(r.tipo());
        s.setLugar(r.lugar());
        s.setFechaInicio(r.fechaInicio());
        s.setToleranciaMinutos(r.toleranciaMinutos() == null ? 10 : Math.max(0, Math.min(r.toleranciaMinutos(), 240)));
        s.setIntervaloQrSegundos(r.intervaloQrSegundos() == null ? 30 : Math.max(10, Math.min(r.intervaloQrSegundos(), 120)));
        s.setCreador(usuarios.findById(au.id()).orElseThrow());
        s.setSecreto(UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
        if (r.tipo() == TipoSesion.CLASE) {
            if (r.cursoId() == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige el curso de la clase");
            Curso c = cursos.findById(r.cursoId()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Curso no encontrado"));
            if (!au.esAdmin() && !c.getDocente().getId().equals(au.id()))
                throw new ApiException(HttpStatus.FORBIDDEN, "Este curso pertenece a otro docente");
            s.setCurso(c);
        }
        return Mapper.sesion(sesiones.save(s));
    }

    @Transactional(readOnly = true)
    public SesionDto obtener(AuthUser au, Long id) {
        return Mapper.sesion(gestionable(au, id));
    }

    @Transactional
    public SesionDto cambiarEstado(AuthUser au, Long id, EstadoSesion nuevo) {
        Sesion s = gestionable(au, id);
        s.setEstado(nuevo);
        return Mapper.sesion(sesiones.save(s));
    }

    /** Todo lo que necesita el panel en vivo: sesión, contadores, lista y el QR vigente. */
    @Transactional(readOnly = true)
    public LiveDto live(AuthUser au, Long id) {
        Sesion s = gestionable(au, id);
        List<Asistencia> lista = asistencias.findBySesionIdOrderByFechaHoraDesc(s.getId());
        List<FilaAsistencia> filas = filas(s, lista);
        QrDto qrActual = s.getEstado() == EstadoSesion.ABIERTA ? qr.actual(s) : null;
        return new LiveDto(Mapper.sesion(s), resumen(s, lista), filas, qrActual);
    }

    /** Registro manual (por ejemplo, un estudiante sin celular o con la batería agotada). */
    @Transactional
    public void marcarManual(AuthUser au, Long id, ManualRequest r) {
        Sesion s = gestionable(au, id);
        Usuario u;
        if (r.usuarioId() != null) {
            u = usuarios.findById(r.usuarioId()).orElse(null);
        } else if (r.identificador() != null && !r.identificador().isBlank()) {
            String t = r.identificador().trim();
            u = usuarios.findByCodigoIgnoreCase(t).or(() -> usuarios.findByEmailIgnoreCase(t)).orElse(null);
        } else {
            u = null;
        }
        if (u == null) throw new ApiException(HttpStatus.NOT_FOUND, "No se encontró a esa persona");
        if (s.getTipo() == TipoSesion.CLASE && !s.getCurso().getEstudiantes().contains(u))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Esa persona no está matriculada en el curso");
        if (asistencias.findBySesionIdAndUsuarioId(s.getId(), u.getId()).isPresent())
            throw new ApiException(HttpStatus.CONFLICT, "Ya tiene asistencia registrada");
        Asistencia a = new Asistencia();
        a.setSesion(s);
        a.setUsuario(u);
        a.setFechaHora(LocalDateTime.now());
        a.setMetodo(MetodoRegistro.MANUAL);
        a.setEstado("TARDANZA".equalsIgnoreCase(r.estado()) ? EstadoAsistencia.TARDANZA : EstadoAsistencia.PRESENTE);
        asistencias.save(a);
    }

    @Transactional
    public void quitarAsistencia(AuthUser au, Long id, Long usuarioId) {
        Sesion s = gestionable(au, id);
        asistencias.findBySesionIdAndUsuarioId(s.getId(), usuarioId).ifPresent(asistencias::delete);
    }

    @Transactional(readOnly = true)
    public byte[] csv(AuthUser au, Long id) {
        Sesion s = gestionable(au, id);
        List<Asistencia> lista = asistencias.findBySesionIdOrderByFechaHoraDesc(s.getId());
        DateTimeFormatter f = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");
        StringBuilder sb = new StringBuilder("\uFEFF");
        sb.append(esc("Sesión")).append(',').append(esc(s.getTitulo())).append("\r\n");
        if (s.getCurso() != null) sb.append(esc("Curso")).append(',').append(esc(s.getCurso().getNombre())).append("\r\n");
        sb.append(esc("Fecha de inicio")).append(',').append(esc(s.getFechaInicio().format(f))).append("\r\n\r\n");
        sb.append("Código,Apellidos y nombres,Estado,Fecha y hora,Método\r\n");
        for (FilaAsistencia fila : filas(s, lista)) {
            sb.append(esc(fila.codigo())).append(',').append(esc(fila.nombre())).append(',')
              .append(esc(fila.estado())).append(',')
              .append(esc(fila.fechaHora() == null ? "" : fila.fechaHora().format(f))).append(',')
              .append(esc(fila.metodo() == null ? "" : fila.metodo())).append("\r\n");
        }
        Resumen r = resumen(s, lista);
        sb.append("\r\n").append("Presentes,").append(r.presentes()).append("\r\n")
          .append("Tardanzas,").append(r.tardanzas()).append("\r\n")
          .append("Faltas/Pendientes,").append(r.ausentes()).append("\r\n")
          .append("% asistencia,").append(r.porcentaje()).append("\r\n");
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    // ---------- utilidades ----------

    private List<FilaAsistencia> filas(Sesion s, List<Asistencia> lista) {
        List<FilaAsistencia> filas = new ArrayList<>();
        Set<Long> yaRegistrados = new HashSet<>();
        for (Asistencia a : lista) {
            Usuario u = a.getUsuario();
            yaRegistrados.add(u.getId());
            filas.add(new FilaAsistencia(u.getId(), u.getCodigo(), u.getNombreCompleto(), a.getEstado().name(),
                a.getFechaHora(), a.getMetodo().name()));
        }
        if (s.getTipo() == TipoSesion.CLASE && s.getCurso() != null) {
            String pendiente = s.getEstado() == EstadoSesion.CERRADA ? "FALTA" : "PENDIENTE";
            s.getCurso().getEstudiantes().stream()
                .filter(e -> !yaRegistrados.contains(e.getId()))
                .sorted(Comparator.comparing(Usuario::getApellidos))
                .forEach(e -> filas.add(new FilaAsistencia(e.getId(), e.getCodigo(), e.getNombreCompleto(), pendiente, null, null)));
        }
        return filas;
    }

    private Resumen resumen(Sesion s, List<Asistencia> lista) {
        int presentes = (int) lista.stream().filter(a -> a.getEstado() == EstadoAsistencia.PRESENTE).count();
        int tardanzas = (int) lista.stream().filter(a -> a.getEstado() == EstadoAsistencia.TARDANZA).count();
        int esperados = (s.getTipo() == TipoSesion.CLASE && s.getCurso() != null)
            ? s.getCurso().getEstudiantes().size() : lista.size();
        int ausentes = Math.max(0, esperados - presentes - tardanzas);
        int pct = esperados == 0 ? 0 : (int) Math.round((presentes + tardanzas) * 100.0 / esperados);
        return new Resumen(esperados, presentes, tardanzas, ausentes, pct);
    }

    private Sesion gestionable(AuthUser au, Long id) {
        Sesion s = sesiones.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sesión no encontrada"));
        if (!au.esAdmin() && !s.getCreador().getId().equals(au.id()))
            throw new ApiException(HttpStatus.FORBIDDEN, "Esta sesión pertenece a otro docente");
        return s;
    }

    private static String esc(String v) {
        if (v == null) return "";
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }
}

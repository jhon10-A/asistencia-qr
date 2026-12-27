package com.unamba.asistencia.service;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.exception.ApiException;
import com.unamba.asistencia.model.*;
import com.unamba.asistencia.repository.*;
import com.unamba.asistencia.security.AuthUser;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AsistenciaService {
    private final SesionRepository sesiones;
    private final UsuarioRepository usuarios;
    private final AsistenciaRepository asistencias;
    private final QrService qr;

    public AsistenciaService(SesionRepository sesiones, UsuarioRepository usuarios,
                             AsistenciaRepository asistencias, QrService qr) {
        this.sesiones = sesiones;
        this.usuarios = usuarios;
        this.asistencias = asistencias;
        this.qr = qr;
    }

    /** Se llama cuando la persona escanea el QR: valida sesión, matrícula, vigencia del código y duplicados. */
    @Transactional
    public RegistroResultado registrar(AuthUser au, RegistrarRequest r) {
        Sesion s = sesiones.findById(r.sesionId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Esa sesión no existe"));
        Usuario u = usuarios.findById(au.id()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sesión no válida"));

        var previa = asistencias.findBySesionIdAndUsuarioId(s.getId(), u.getId());
        if (previa.isPresent()) return resultado(previa.get(), true);

        if (s.getEstado() != EstadoSesion.ABIERTA)
            throw new ApiException(HttpStatus.CONFLICT, "La toma de asistencia de esta sesión no está abierta");
        if (s.getTipo() == TipoSesion.CLASE && !s.getCurso().getEstudiantes().contains(u))
            throw new ApiException(HttpStatus.FORBIDDEN, "No estás matriculado en el curso " + s.getCurso().getNombre());
        if (!qr.valido(s, r.token()))
            throw new ApiException(HttpStatus.BAD_REQUEST,
                "El código QR venció. Escanea el que se muestra ahora en la pantalla del aula.");

        LocalDateTime ahora = LocalDateTime.now();
        Asistencia a = new Asistencia();
        a.setSesion(s);
        a.setUsuario(u);
        a.setFechaHora(ahora);
        a.setMetodo(MetodoRegistro.QR);
        a.setEstado(ahora.isAfter(s.getFechaInicio().plusMinutes(s.getToleranciaMinutos()))
            ? EstadoAsistencia.TARDANZA : EstadoAsistencia.PRESENTE);
        asistencias.saveAndFlush(a);
        return resultado(a, false);
    }

    @Transactional(readOnly = true)
    public List<MiAsistencia> mias(AuthUser au) {
        return asistencias.findByUsuarioIdOrderByFechaHoraDesc(au.id()).stream().map(a -> {
            Sesion s = a.getSesion();
            return new MiAsistencia(a.getId(), s.getTitulo(), s.getTipo(),
                s.getCurso() != null ? s.getCurso().getNombre() : null,
                s.getFechaInicio(), a.getFechaHora(), a.getEstado().name(), a.getMetodo().name());
        }).toList();
    }

    private RegistroResultado resultado(Asistencia a, boolean ya) {
        Sesion s = a.getSesion();
        String msg = ya ? "Tu asistencia ya estaba registrada."
            : a.getEstado() == EstadoAsistencia.TARDANZA ? "Asistencia registrada con tardanza." : "¡Asistencia registrada!";
        return new RegistroResultado(ya, a.getEstado().name(), a.getFechaHora(), s.getTitulo(),
            s.getCurso() != null ? s.getCurso().getNombre() : null, msg);
    }
}

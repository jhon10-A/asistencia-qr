package com.unamba.asistencia.service;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.dto.Mapper;
import com.unamba.asistencia.model.*;
import com.unamba.asistencia.repository.*;
import com.unamba.asistencia.security.AuthUser;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {
    private final SesionRepository sesiones;
    private final CursoRepository cursos;
    private final UsuarioRepository usuarios;
    private final AsistenciaRepository asistencias;

    public DashboardService(SesionRepository sesiones, CursoRepository cursos, UsuarioRepository usuarios,
                            AsistenciaRepository asistencias) {
        this.sesiones = sesiones;
        this.cursos = cursos;
        this.usuarios = usuarios;
        this.asistencias = asistencias;
    }

    @Transactional(readOnly = true)
    public DashboardDto resumen(AuthUser au) {
        return switch (au.rol()) {
            case ADMIN -> {
                long pres = asistencias.countByEstado(EstadoAsistencia.PRESENTE);
                long tard = asistencias.countByEstado(EstadoAsistencia.TARDANZA);
                yield new DashboardDto(cursos.count(), sesiones.count(), sesiones.countByEstado(EstadoSesion.ABIERTA),
                    pres, tard, 0, usuarios.count(), 0, recientes(sesiones.findAllByOrderByFechaInicioDesc()));
            }
            case DOCENTE -> {
                long pres = asistencias.countBySesionCreadorIdAndEstado(au.id(), EstadoAsistencia.PRESENTE);
                long tard = asistencias.countBySesionCreadorIdAndEstado(au.id(), EstadoAsistencia.TARDANZA);
                yield new DashboardDto(cursos.countByDocenteId(au.id()), sesiones.countByCreadorId(au.id()),
                    sesiones.countByCreadorIdAndEstado(au.id(), EstadoSesion.ABIERTA), pres, tard, 0, 0, 0,
                    recientes(sesiones.findByCreadorIdOrderByFechaInicioDesc(au.id())));
            }
            case ESTUDIANTE -> estudiante(au);
        };
    }

    private DashboardDto estudiante(AuthUser au) {
        List<Sesion> visibles = sesiones.visiblesParaEstudiante(au.id(), TipoSesion.EVENTO);
        List<Asistencia> mias = asistencias.findByUsuarioIdOrderByFechaHoraDesc(au.id());
        Set<Long> asistidas = mias.stream().map(a -> a.getSesion().getId()).collect(Collectors.toSet());
        long pres = mias.stream().filter(a -> a.getEstado() == EstadoAsistencia.PRESENTE).count();
        long tard = mias.size() - pres;
        // Falta = clase ya cerrada a la que no asistió
        long faltas = visibles.stream()
            .filter(s -> s.getTipo() == TipoSesion.CLASE && s.getEstado() == EstadoSesion.CERRADA && !asistidas.contains(s.getId()))
            .count();
        long exigibles = pres + tard + faltas;
        int pct = exigibles == 0 ? 0 : (int) Math.round((pres + tard) * 100.0 / exigibles);
        long abiertas = visibles.stream().filter(s -> s.getEstado() == EstadoSesion.ABIERTA).count();
        return new DashboardDto(cursos.findByEstudianteId(au.id()).size(), visibles.size(), abiertas, pres, tard, faltas,
            0, pct, recientes(visibles));
    }

    private List<SesionDto> recientes(List<Sesion> lista) {
        return lista.stream().limit(5).map(Mapper::sesion).toList();
    }
}

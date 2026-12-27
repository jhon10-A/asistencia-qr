package com.unamba.asistencia.dto;

import com.unamba.asistencia.dto.Dto.*;
import com.unamba.asistencia.model.*;

/** Convierte entidades a DTOs. Debe llamarse dentro de una transacción (relaciones LAZY). */
public final class Mapper {
    private Mapper() {}

    public static UsuarioDto usuario(Usuario u) {
        return new UsuarioDto(u.getId(), u.getCodigo(), u.getNombres(), u.getApellidos(), u.getEmail(), u.getRol(), u.isActivo());
    }

    public static CursoDto curso(Curso c) {
        return new CursoDto(c.getId(), c.getCodigo(), c.getNombre(), c.getDescripcion(),
            c.getDocente().getNombreCompleto(), c.getEstudiantes().size());
    }

    public static SesionDto sesion(Sesion s) {
        Curso c = s.getCurso();
        return new SesionDto(s.getId(), s.getTitulo(), s.getTipo(), c != null ? c.getId() : null,
            c != null ? c.getNombre() : null, s.getLugar(), s.getFechaInicio(), s.getToleranciaMinutos(),
            s.getIntervaloQrSegundos(), s.getEstado(), s.getCreador().getNombreCompleto());
    }
}

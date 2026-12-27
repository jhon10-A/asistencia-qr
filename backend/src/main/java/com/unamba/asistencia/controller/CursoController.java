package com.unamba.asistencia.controller;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.security.AuthUser;
import com.unamba.asistencia.service.CursoService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cursos")
public class CursoController {
    private final CursoService service;
    public CursoController(CursoService service) { this.service = service; }

    @GetMapping
    public List<CursoDto> listar(@AuthenticationPrincipal AuthUser u) { return service.listar(u); }

    @PostMapping
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public CursoDto crear(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody CursoRequest r) { return service.crear(u, r); }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public CursoDetalle detalle(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) { return service.detalle(u, id); }

    @PostMapping("/{id}/estudiantes")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public MatriculaResultado matricular(@AuthenticationPrincipal AuthUser u, @PathVariable Long id,
                                         @Valid @RequestBody MatriculaRequest r) {
        return service.matricular(u, id, r.identificadores());
    }

    @DeleteMapping("/{id}/estudiantes/{usuarioId}")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public void quitar(@AuthenticationPrincipal AuthUser u, @PathVariable Long id, @PathVariable Long usuarioId) {
        service.quitarEstudiante(u, id, usuarioId);
    }
}

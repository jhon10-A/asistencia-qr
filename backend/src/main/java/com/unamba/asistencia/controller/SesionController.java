package com.unamba.asistencia.controller;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.model.EstadoSesion;
import com.unamba.asistencia.security.AuthUser;
import com.unamba.asistencia.service.SesionService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sesiones")
public class SesionController {
    private final SesionService service;
    public SesionController(SesionService service) { this.service = service; }

    @GetMapping
    public List<SesionDto> listar(@AuthenticationPrincipal AuthUser u) { return service.listar(u); }

    @PostMapping
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public SesionDto crear(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody SesionRequest r) { return service.crear(u, r); }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public SesionDto obtener(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) { return service.obtener(u, id); }

    @PostMapping("/{id}/abrir")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public SesionDto abrir(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) {
        return service.cambiarEstado(u, id, EstadoSesion.ABIERTA);
    }

    @PostMapping("/{id}/cerrar")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public SesionDto cerrar(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) {
        return service.cambiarEstado(u, id, EstadoSesion.CERRADA);
    }

    @GetMapping("/{id}/live")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public LiveDto live(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) { return service.live(u, id); }

    @PostMapping("/{id}/manual")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public void manual(@AuthenticationPrincipal AuthUser u, @PathVariable Long id, @RequestBody ManualRequest r) {
        service.marcarManual(u, id, r);
    }

    @DeleteMapping("/{id}/asistencias/{usuarioId}")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public void quitar(@AuthenticationPrincipal AuthUser u, @PathVariable Long id, @PathVariable Long usuarioId) {
        service.quitarAsistencia(u, id, usuarioId);
    }

    @GetMapping("/{id}/reporte.csv")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMIN')")
    public ResponseEntity<byte[]> reporte(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) {
        byte[] data = service.csv(u, id);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"asistencia-sesion-" + id + ".csv\"")
            .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
            .body(data);
    }
}

package com.unamba.asistencia.controller;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.security.AuthUser;
import com.unamba.asistencia.service.AsistenciaService;
import com.unamba.asistencia.service.DashboardService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AsistenciaController {
    private final AsistenciaService service;
    private final DashboardService dashboard;

    public AsistenciaController(AsistenciaService service, DashboardService dashboard) {
        this.service = service;
        this.dashboard = dashboard;
    }

    /** Lo llama el estudiante al escanear el QR. */
    @PostMapping("/asistencia/registrar")
    public RegistroResultado registrar(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody RegistrarRequest r) {
        return service.registrar(u, r);
    }

    @GetMapping("/asistencia/mis")
    public List<MiAsistencia> mias(@AuthenticationPrincipal AuthUser u) { return service.mias(u); }

    @GetMapping("/dashboard")
    public DashboardDto dashboard(@AuthenticationPrincipal AuthUser u) { return dashboard.resumen(u); }
}

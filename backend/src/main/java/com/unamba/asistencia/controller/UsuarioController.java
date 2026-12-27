package com.unamba.asistencia.controller;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.service.UsuarioService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/usuarios")
@PreAuthorize("hasRole('ADMIN')")
public class UsuarioController {
    private final UsuarioService service;
    public UsuarioController(UsuarioService service) { this.service = service; }

    @GetMapping
    public List<UsuarioDto> listar() { return service.listar(); }

    @PostMapping
    public UsuarioDto crear(@Valid @RequestBody UsuarioRequest r) { return service.crear(r); }

    @PutMapping("/{id}")
    public UsuarioDto actualizar(@PathVariable Long id, @Valid @RequestBody UsuarioRequest r) { return service.actualizar(id, r); }
}

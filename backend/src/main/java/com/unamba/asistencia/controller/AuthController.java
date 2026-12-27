package com.unamba.asistencia.controller;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.security.AuthUser;
import com.unamba.asistencia.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) { return auth.login(r); }

    @PostMapping("/registro")
    public AuthResponse registro(@Valid @RequestBody RegistroRequest r) { return auth.registro(r); }

    @GetMapping("/me")
    public UsuarioDto me(@AuthenticationPrincipal AuthUser u) { return auth.me(u); }
}

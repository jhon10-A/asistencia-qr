package com.unamba.asistencia.security;

import com.unamba.asistencia.model.Rol;

/** Usuario autenticado que se inyecta en los controladores con @AuthenticationPrincipal. */
public record AuthUser(Long id, String email, Rol rol) {
    public boolean esAdmin() { return rol == Rol.ADMIN; }
}

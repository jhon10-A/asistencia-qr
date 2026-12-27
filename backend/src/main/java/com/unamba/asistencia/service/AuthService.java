package com.unamba.asistencia.service;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.dto.Mapper;
import com.unamba.asistencia.exception.ApiException;
import com.unamba.asistencia.model.Rol;
import com.unamba.asistencia.model.Usuario;
import com.unamba.asistencia.repository.UsuarioRepository;
import com.unamba.asistencia.security.AuthUser;
import com.unamba.asistencia.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder encoder, JwtService jwt) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public AuthResponse login(LoginRequest r) {
        ApiException invalido = new ApiException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos");
        Usuario u = usuarios.findByEmailIgnoreCase(r.email().trim()).orElseThrow(() -> invalido);
        if (!encoder.matches(r.password(), u.getPassword())) throw invalido;
        if (!u.isActivo()) throw new ApiException(HttpStatus.FORBIDDEN, "Tu cuenta está desactivada. Contacta al administrador.");
        return new AuthResponse(jwt.generar(u), Mapper.usuario(u));
    }

    public AuthResponse registro(RegistroRequest r) {
        if (usuarios.existsByEmailIgnoreCase(r.email().trim()))
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo");
        if (usuarios.existsByCodigoIgnoreCase(r.codigo().trim()))
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese código");
        Usuario u = new Usuario(r.codigo().trim(), r.nombres().trim(), r.apellidos().trim(),
            r.email().trim().toLowerCase(), encoder.encode(r.password()), Rol.ESTUDIANTE);
        usuarios.save(u);
        return new AuthResponse(jwt.generar(u), Mapper.usuario(u));
    }

    public UsuarioDto me(AuthUser au) {
        return usuarios.findById(au.id()).map(Mapper::usuario)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sesión no válida"));
    }
}

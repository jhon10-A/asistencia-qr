package com.unamba.asistencia.service;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.dto.Mapper;
import com.unamba.asistencia.exception.ApiException;
import com.unamba.asistencia.model.Usuario;
import com.unamba.asistencia.repository.UsuarioRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UsuarioService {
    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;

    public UsuarioService(UsuarioRepository usuarios, PasswordEncoder encoder) {
        this.usuarios = usuarios;
        this.encoder = encoder;
    }

    public List<UsuarioDto> listar() {
        return usuarios.findAllByOrderByApellidosAsc().stream().map(Mapper::usuario).toList();
    }

    public UsuarioDto crear(UsuarioRequest r) {
        if (r.password() == null || r.password().length() < 6)
            throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña debe tener al menos 6 caracteres");
        if (usuarios.existsByEmailIgnoreCase(r.email().trim()))
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo");
        if (usuarios.existsByCodigoIgnoreCase(r.codigo().trim()))
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario con ese código");
        Usuario u = new Usuario(r.codigo().trim(), r.nombres().trim(), r.apellidos().trim(),
            r.email().trim().toLowerCase(), encoder.encode(r.password()), r.rol());
        u.setActivo(r.activo() == null || r.activo());
        return Mapper.usuario(usuarios.save(u));
    }

    public UsuarioDto actualizar(Long id, UsuarioRequest r) {
        Usuario u = usuarios.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        usuarios.findByEmailIgnoreCase(r.email().trim()).filter(o -> !o.getId().equals(id))
            .ifPresent(o -> { throw new ApiException(HttpStatus.CONFLICT, "Ese correo ya lo usa otro usuario"); });
        usuarios.findByCodigoIgnoreCase(r.codigo().trim()).filter(o -> !o.getId().equals(id))
            .ifPresent(o -> { throw new ApiException(HttpStatus.CONFLICT, "Ese código ya lo usa otro usuario"); });
        u.setCodigo(r.codigo().trim());
        u.setNombres(r.nombres().trim());
        u.setApellidos(r.apellidos().trim());
        u.setEmail(r.email().trim().toLowerCase());
        u.setRol(r.rol());
        if (r.activo() != null) u.setActivo(r.activo());
        if (r.password() != null && !r.password().isBlank()) {
            if (r.password().length() < 6)
                throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña debe tener al menos 6 caracteres");
            u.setPassword(encoder.encode(r.password()));
        }
        return Mapper.usuario(usuarios.save(u));
    }
}

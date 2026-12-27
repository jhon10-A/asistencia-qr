package com.unamba.asistencia.repository;

import com.unamba.asistencia.model.Rol;
import com.unamba.asistencia.model.Usuario;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmailIgnoreCase(String email);
    Optional<Usuario> findByCodigoIgnoreCase(String codigo);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByCodigoIgnoreCase(String codigo);
    List<Usuario> findAllByOrderByApellidosAsc();
    long countByRol(Rol rol);
}

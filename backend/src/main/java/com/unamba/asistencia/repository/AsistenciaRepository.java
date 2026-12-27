package com.unamba.asistencia.repository;

import com.unamba.asistencia.model.Asistencia;
import com.unamba.asistencia.model.EstadoAsistencia;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AsistenciaRepository extends JpaRepository<Asistencia, Long> {
    List<Asistencia> findBySesionIdOrderByFechaHoraDesc(Long sesionId);
    Optional<Asistencia> findBySesionIdAndUsuarioId(Long sesionId, Long usuarioId);
    List<Asistencia> findByUsuarioIdOrderByFechaHoraDesc(Long usuarioId);
    long countByEstado(EstadoAsistencia estado);
    long countBySesionCreadorId(Long creadorId);
    long countBySesionCreadorIdAndEstado(Long creadorId, EstadoAsistencia estado);
    long countByUsuarioIdAndEstado(Long usuarioId, EstadoAsistencia estado);
}

package com.unamba.asistencia.repository;

import com.unamba.asistencia.model.EstadoSesion;
import com.unamba.asistencia.model.Sesion;
import com.unamba.asistencia.model.TipoSesion;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SesionRepository extends JpaRepository<Sesion, Long> {
    List<Sesion> findByCreadorIdOrderByFechaInicioDesc(Long creadorId);
    List<Sesion> findAllByOrderByFechaInicioDesc();
    long countByCreadorId(Long creadorId);
    long countByCreadorIdAndEstado(Long creadorId, EstadoSesion estado);
    long countByEstado(EstadoSesion estado);

    /** Sesiones visibles para un estudiante: eventos abiertos a todos + clases de sus cursos. */
    @Query("select s from Sesion s left join s.curso c where s.tipo = :evento "
         + "or c.id in (select c2.id from Curso c2 join c2.estudiantes e where e.id = :uid) "
         + "order by s.fechaInicio desc")
    List<Sesion> visiblesParaEstudiante(@Param("uid") Long uid, @Param("evento") TipoSesion evento);
}

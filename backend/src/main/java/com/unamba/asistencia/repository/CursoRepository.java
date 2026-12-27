package com.unamba.asistencia.repository;

import com.unamba.asistencia.model.Curso;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CursoRepository extends JpaRepository<Curso, Long> {
    List<Curso> findByDocenteIdOrderByNombreAsc(Long docenteId);
    List<Curso> findAllByOrderByNombreAsc();
    boolean existsByCodigoIgnoreCase(String codigo);
    long countByDocenteId(Long docenteId);

    @Query("select c from Curso c join c.estudiantes e where e.id = :uid order by c.nombre")
    List<Curso> findByEstudianteId(@Param("uid") Long uid);
}

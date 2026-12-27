package com.unamba.asistencia.service;

import static com.unamba.asistencia.dto.Dto.*;

import com.unamba.asistencia.dto.Mapper;
import com.unamba.asistencia.exception.ApiException;
import com.unamba.asistencia.model.Curso;
import com.unamba.asistencia.model.Rol;
import com.unamba.asistencia.model.Usuario;
import com.unamba.asistencia.repository.CursoRepository;
import com.unamba.asistencia.repository.UsuarioRepository;
import com.unamba.asistencia.security.AuthUser;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CursoService {
    private final CursoRepository cursos;
    private final UsuarioRepository usuarios;

    public CursoService(CursoRepository cursos, UsuarioRepository usuarios) {
        this.cursos = cursos;
        this.usuarios = usuarios;
    }

    @Transactional(readOnly = true)
    public List<CursoDto> listar(AuthUser au) {
        List<Curso> lista = switch (au.rol()) {
            case ADMIN -> cursos.findAllByOrderByNombreAsc();
            case DOCENTE -> cursos.findByDocenteIdOrderByNombreAsc(au.id());
            case ESTUDIANTE -> cursos.findByEstudianteId(au.id());
        };
        return lista.stream().map(Mapper::curso).toList();
    }

    @Transactional
    public CursoDto crear(AuthUser au, CursoRequest r) {
        if (cursos.existsByCodigoIgnoreCase(r.codigo().trim()))
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un curso con ese código");
        Usuario docente = usuarios.findById(au.id()).orElseThrow();
        Curso c = new Curso();
        c.setCodigo(r.codigo().trim());
        c.setNombre(r.nombre().trim());
        c.setDescripcion(r.descripcion());
        c.setDocente(docente);
        return Mapper.curso(cursos.save(c));
    }

    @Transactional(readOnly = true)
    public CursoDetalle detalle(AuthUser au, Long id) {
        Curso c = gestionable(au, id);
        List<UsuarioDto> est = c.getEstudiantes().stream()
            .sorted(Comparator.comparing(Usuario::getApellidos))
            .map(Mapper::usuario).toList();
        return new CursoDetalle(Mapper.curso(c), est);
    }

    /** Matrícula masiva: acepta códigos o correos separados por saltos de línea, comas, punto y coma o espacios. */
    @Transactional
    public MatriculaResultado matricular(AuthUser au, Long id, String identificadores) {
        Curso c = gestionable(au, id);
        int agregados = 0;
        List<String> noEncontrados = new ArrayList<>();
        List<String> omitidos = new ArrayList<>();
        for (String token : identificadores.split("[\\s,;]+")) {
            String t = token.trim();
            if (t.isEmpty()) continue;
            Usuario u = usuarios.findByCodigoIgnoreCase(t).or(() -> usuarios.findByEmailIgnoreCase(t)).orElse(null);
            if (u == null) { noEncontrados.add(t); continue; }
            if (u.getRol() != Rol.ESTUDIANTE || !u.isActivo() || c.getEstudiantes().contains(u)) { omitidos.add(t); continue; }
            c.getEstudiantes().add(u);
            agregados++;
        }
        cursos.save(c);
        return new MatriculaResultado(agregados, noEncontrados, omitidos);
    }

    @Transactional
    public void quitarEstudiante(AuthUser au, Long cursoId, Long usuarioId) {
        Curso c = gestionable(au, cursoId);
        c.getEstudiantes().removeIf(u -> u.getId().equals(usuarioId));
        cursos.save(c);
    }

    private Curso gestionable(AuthUser au, Long id) {
        Curso c = cursos.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Curso no encontrado"));
        if (!au.esAdmin() && !c.getDocente().getId().equals(au.id()))
            throw new ApiException(HttpStatus.FORBIDDEN, "Este curso pertenece a otro docente");
        return c;
    }
}

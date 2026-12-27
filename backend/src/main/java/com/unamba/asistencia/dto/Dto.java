package com.unamba.asistencia.dto;

import com.unamba.asistencia.model.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;

/** Todos los objetos de entrada/salida de la API. */
public final class Dto {
    private Dto() {}

    // ---- Auth / usuarios ----
    public record LoginRequest(@NotBlank(message = "Ingresa tu correo") String email,
                               @NotBlank(message = "Ingresa tu contraseña") String password) {}
    public record RegistroRequest(@NotBlank(message = "El código es obligatorio") @Size(max = 20) String codigo,
                                  @NotBlank(message = "Los nombres son obligatorios") String nombres,
                                  @NotBlank(message = "Los apellidos son obligatorios") String apellidos,
                                  @NotBlank(message = "El correo es obligatorio") @Email(message = "Correo no válido") String email,
                                  @NotBlank @Size(min = 6, message = "La contraseña debe tener al menos 6 caracteres") String password) {}
    public record UsuarioDto(Long id, String codigo, String nombres, String apellidos, String email, Rol rol, boolean activo) {}
    public record AuthResponse(String token, UsuarioDto usuario) {}
    public record UsuarioRequest(@NotBlank String codigo, @NotBlank String nombres, @NotBlank String apellidos,
                                 @NotBlank @Email String email, String password, @NotNull Rol rol, Boolean activo) {}

    // ---- Cursos ----
    public record CursoRequest(@NotBlank(message = "El código del curso es obligatorio") String codigo,
                               @NotBlank(message = "El nombre del curso es obligatorio") String nombre,
                               String descripcion) {}
    public record CursoDto(Long id, String codigo, String nombre, String descripcion, String docente, int totalEstudiantes) {}
    public record CursoDetalle(CursoDto curso, List<UsuarioDto> estudiantes) {}
    public record MatriculaRequest(@NotBlank(message = "Escribe al menos un código o correo") String identificadores) {}
    public record MatriculaResultado(int agregados, List<String> noEncontrados, List<String> omitidos) {}

    // ---- Sesiones ----
    public record SesionRequest(@NotBlank(message = "El título es obligatorio") String titulo,
                                @NotNull TipoSesion tipo, Long cursoId, String lugar,
                                @NotNull(message = "La fecha de inicio es obligatoria") LocalDateTime fechaInicio,
                                Integer toleranciaMinutos, Integer intervaloQrSegundos) {}
    public record SesionDto(Long id, String titulo, TipoSesion tipo, Long cursoId, String cursoNombre, String lugar,
                            LocalDateTime fechaInicio, int toleranciaMinutos, int intervaloQrSegundos,
                            EstadoSesion estado, String creador) {}
    public record QrDto(String token, int segundosRestantes, int intervalo) {}
    public record FilaAsistencia(Long usuarioId, String codigo, String nombre, String estado, LocalDateTime fechaHora, String metodo) {}
    public record Resumen(int esperados, int presentes, int tardanzas, int ausentes, int porcentaje) {}
    public record LiveDto(SesionDto sesion, Resumen resumen, List<FilaAsistencia> filas, QrDto qr) {}
    public record ManualRequest(Long usuarioId, String identificador, String estado) {}

    // ---- Asistencia ----
    public record RegistrarRequest(@NotNull Long sesionId, @NotBlank String token) {}
    public record RegistroResultado(boolean yaRegistrado, String estado, LocalDateTime fechaHora,
                                    String sesion, String curso, String mensaje) {}
    public record MiAsistencia(Long id, String sesion, TipoSesion tipo, String curso, LocalDateTime fechaSesion,
                               LocalDateTime fechaHora, String estado, String metodo) {}

    // ---- Dashboard ----
    public record DashboardDto(long cursos, long sesiones, long sesionesAbiertas, long presentes, long tardanzas,
                               long faltas, long usuarios, int porcentaje, List<SesionDto> recientes) {}

    public record MensajeError(String message) {}
}

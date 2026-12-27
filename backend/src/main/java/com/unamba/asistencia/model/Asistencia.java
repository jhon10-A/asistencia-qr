package com.unamba.asistencia.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Un solo registro por usuario y sesión (restricción única en la BD). */
@Entity
@Table(name = "asistencias",
    uniqueConstraints = @UniqueConstraint(name = "uk_asistencia_sesion_usuario", columnNames = {"sesion_id", "usuario_id"}))
public class Asistencia {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sesion_id")
    private Sesion sesion;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;
    @Column(nullable = false)
    private LocalDateTime fechaHora;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private EstadoAsistencia estado;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private MetodoRegistro metodo = MetodoRegistro.QR;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Sesion getSesion() { return sesion; }
    public void setSesion(Sesion sesion) { this.sesion = sesion; }
    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public LocalDateTime getFechaHora() { return fechaHora; }
    public void setFechaHora(LocalDateTime fechaHora) { this.fechaHora = fechaHora; }
    public EstadoAsistencia getEstado() { return estado; }
    public void setEstado(EstadoAsistencia estado) { this.estado = estado; }
    public MetodoRegistro getMetodo() { return metodo; }
    public void setMetodo(MetodoRegistro metodo) { this.metodo = metodo; }
}

package com.unamba.asistencia.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Una clase o un evento en el que se toma asistencia. */
@Entity
@Table(name = "sesiones")
public class Sesion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 200)
    private String titulo;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private TipoSesion tipo;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "curso_id")
    private Curso curso;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creador_id")
    private Usuario creador;
    @Column(length = 150)
    private String lugar;
    @Column(nullable = false)
    private LocalDateTime fechaInicio;
    /** Minutos después del inicio a partir de los cuales se registra TARDANZA. */
    @Column(nullable = false)
    private int toleranciaMinutos = 10;
    /** Cada cuántos segundos cambia el código QR. */
    @Column(nullable = false)
    private int intervaloQrSegundos = 30;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private EstadoSesion estado = EstadoSesion.PROGRAMADA;
    /** Secreto con el que se firman los QR de esta sesión. */
    @Column(nullable = false, length = 80)
    private String secreto;
    @Column(nullable = false)
    private LocalDateTime creadaEn = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public TipoSesion getTipo() { return tipo; }
    public void setTipo(TipoSesion tipo) { this.tipo = tipo; }
    public Curso getCurso() { return curso; }
    public void setCurso(Curso curso) { this.curso = curso; }
    public Usuario getCreador() { return creador; }
    public void setCreador(Usuario creador) { this.creador = creador; }
    public String getLugar() { return lugar; }
    public void setLugar(String lugar) { this.lugar = lugar; }
    public LocalDateTime getFechaInicio() { return fechaInicio; }
    public void setFechaInicio(LocalDateTime fechaInicio) { this.fechaInicio = fechaInicio; }
    public int getToleranciaMinutos() { return toleranciaMinutos; }
    public void setToleranciaMinutos(int toleranciaMinutos) { this.toleranciaMinutos = toleranciaMinutos; }
    public int getIntervaloQrSegundos() { return intervaloQrSegundos; }
    public void setIntervaloQrSegundos(int intervaloQrSegundos) { this.intervaloQrSegundos = intervaloQrSegundos; }
    public EstadoSesion getEstado() { return estado; }
    public void setEstado(EstadoSesion estado) { this.estado = estado; }
    public String getSecreto() { return secreto; }
    public void setSecreto(String secreto) { this.secreto = secreto; }
    public LocalDateTime getCreadaEn() { return creadaEn; }
    public void setCreadaEn(LocalDateTime creadaEn) { this.creadaEn = creadaEn; }
}

-- =====================================================================
--  Sistema de Asistencia Académica con QR dinámicos  ·  UNAMBA
--  Script de base de datos para MySQL 8+
--  Uso:  mysql -u root -p < asistencia_qr.sql
--  (o ábrelo en MySQL Workbench / DBeaver y ejecútalo completo)
-- =====================================================================
CREATE DATABASE IF NOT EXISTS asistencia_qr CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE asistencia_qr;

DROP TABLE IF EXISTS asistencias;
DROP TABLE IF EXISTS curso_estudiante;
DROP TABLE IF EXISTS sesiones;
DROP TABLE IF EXISTS cursos;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id        BIGINT AUTO_INCREMENT PRIMARY KEY,
  codigo    VARCHAR(20)  NOT NULL UNIQUE,
  nombres   VARCHAR(100) NOT NULL,
  apellidos VARCHAR(100) NOT NULL,
  email     VARCHAR(150) NOT NULL UNIQUE,
  password  VARCHAR(255) NOT NULL,                 -- BCrypt
  rol       VARCHAR(20)  NOT NULL,                 -- ESTUDIANTE | DOCENTE | ADMIN
  activo    BIT(1)       NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE cursos (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  codigo      VARCHAR(30)  NOT NULL UNIQUE,
  nombre      VARCHAR(150) NOT NULL,
  descripcion VARCHAR(255),
  docente_id  BIGINT NOT NULL,
  CONSTRAINT fk_curso_docente FOREIGN KEY (docente_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

CREATE TABLE curso_estudiante (
  curso_id   BIGINT NOT NULL,
  usuario_id BIGINT NOT NULL,
  PRIMARY KEY (curso_id, usuario_id),
  CONSTRAINT fk_ce_curso   FOREIGN KEY (curso_id)   REFERENCES cursos(id)   ON DELETE CASCADE,
  CONSTRAINT fk_ce_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Una sesión es una clase (de un curso) o un evento universitario
CREATE TABLE sesiones (
  id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
  titulo                VARCHAR(200) NOT NULL,
  tipo                  VARCHAR(20)  NOT NULL,     -- CLASE | EVENTO
  curso_id              BIGINT NULL,
  creador_id            BIGINT NOT NULL,
  lugar                 VARCHAR(150),
  fecha_inicio          DATETIME(6) NOT NULL,
  tolerancia_minutos    INT NOT NULL DEFAULT 10,   -- pasado este tiempo => TARDANZA
  intervalo_qr_segundos INT NOT NULL DEFAULT 30,   -- cada cuánto cambia el QR
  estado                VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADA',  -- PROGRAMADA | ABIERTA | CERRADA
  secreto               VARCHAR(80) NOT NULL,      -- clave para firmar los QR dinámicos
  creada_en             DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_sesion_curso   FOREIGN KEY (curso_id)   REFERENCES cursos(id),
  CONSTRAINT fk_sesion_creador FOREIGN KEY (creador_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

-- Un solo registro por usuario y sesión (evita duplicados a nivel de base de datos)
CREATE TABLE asistencias (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  sesion_id  BIGINT NOT NULL,
  usuario_id BIGINT NOT NULL,
  fecha_hora DATETIME(6) NOT NULL,
  estado     VARCHAR(20) NOT NULL,                 -- PRESENTE | TARDANZA  (las faltas se calculan)
  metodo     VARCHAR(20) NOT NULL DEFAULT 'QR',    -- QR | MANUAL
  CONSTRAINT uk_asistencia_sesion_usuario UNIQUE (sesion_id, usuario_id),
  CONSTRAINT fk_asis_sesion  FOREIGN KEY (sesion_id)  REFERENCES sesiones(id)  ON DELETE CASCADE,
  CONSTRAINT fk_asis_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)  ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_asistencias_usuario ON asistencias(usuario_id);
CREATE INDEX idx_sesiones_creador    ON sesiones(creador_id);

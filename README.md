# Sistema de Asistencia Académica con Códigos QR Dinámicos

UNAMBA · Escuela Profesional de Ingeniería Informática y de Sistemas · Gerencia de Proyectos de TI

**Cómo funciona:** el docente abre la sesión y proyecta un código QR que **cambia cada 30 segundos**.
Los estudiantes lo escanean con su celular y quedan registrados automáticamente (una sola vez por sesión).
El docente ve la lista llenarse **en vivo**, y al cerrar la sesión los que no escanearon quedan como **falta**.

```
asistencia-qr/
├── backend/      Spring Boot 3 (Java 17+) + JPA + Spring Security (JWT)
├── frontend/     Angular 18
├── database/     asistencia_qr.sql  (script MySQL con el esquema)
├── iniciar-backend.bat / .sh
└── iniciar-frontend.bat / .sh
```

## Configuración local

Las cuentas de demostración son públicas. Usa este proyecto en un entorno de prueba. H2 se crea al iniciar. Sin JWT_SECRET se genera una clave temporal y al reiniciar debes volver a iniciar sesión. Para conservar sesiones define JWT_SECRET en el entorno con al menos 32 bytes aleatorios. No subas secretos a Git.

## Requisitos
- **Java 17 o superior** y **Maven 3.9+** (o abre la carpeta `backend` en IntelliJ IDEA / Spring Tools / VS Code y ejecuta `AsistenciaQrApplication`)
- **Node.js 18.19+ / 20 / 22** y npm
- MySQL 8 **solo si** quieres usar MySQL (por defecto usa una base local que no requiere instalar nada)

## Ejecutar (modo local, sin instalar base de datos)
Abre **dos terminales**:

```bash
# Terminal 1 – Backend  (http://localhost:8080)
cd backend
mvn spring-boot:run

# Terminal 2 – Frontend  (http://localhost:4200)
cd frontend
npm install
npm start
```
En Windows puedes hacer doble clic en `iniciar-backend.bat` y `iniciar-frontend.bat`.

Abre **http://localhost:4200**. La primera vez el backend crea la base de datos (carpeta `backend/data/`) y carga datos de demostración.

### Cuentas de prueba
| Rol | Correo | Contraseña |
|---|---|---|
| Docente | docente@example.com | docente123 |
| Administrador | admin@example.com | admin123 |
| Estudiante | estudiante01@example.com | estudiante123 |

En la pantalla de login hay botones para entrar con un clic.

## Cómo hacer la demostración (con celulares)
1. Conecta la PC y los celulares a la **misma red Wi‑Fi**. Averigua la IP de la PC (`ipconfig` en Windows → "Dirección IPv4", por ejemplo `192.168.1.20`).
2. En la PC, abre el sistema con esa IP, **no** con localhost: `http://192.168.1.20:4200` (el QR usa la dirección con la que abriste la página; así los celulares pueden entrar).
3. Entra como **docente** → *Sesiones* → abre **"Sesión 2: Scrum y planificación de sprints"** → **Abrir asistencia**. Aparece el QR con cuenta regresiva. Usa **Proyectar en pantalla** para verlo grande.
4. En el celular, abre la **cámara**, apunta al QR y toca el enlace. Inicia sesión como estudiante (la primera vez) y la asistencia se registra sola.
5. En la PC verás al estudiante aparecer en la lista en 1–2 segundos. Prueba también: escanear dos veces (no duplica), usar una captura vieja del QR (la rechaza), **Cerrar asistencia** (pendientes pasan a falta) y **Descargar CSV**.

> Si el celular no abre la página, permite el puerto 4200 en el firewall de Windows (Red privada).
> La cámara *dentro* de la app (menú *Escanear QR* del estudiante) solo funciona en `localhost` o HTTPS; con HTTP por IP usa la app de cámara del celular, que siempre funciona.

## Pasar a MySQL
1. Ejecuta el script `database/asistencia_qr.sql` en MySQL (Workbench, DBeaver o `mysql -u root -p < database/asistencia_qr.sql`). Crea la base `asistencia_qr` y las tablas. El script elimina tablas existentes. Úsalo solo en una base de prueba vacía.
2. Inicia el backend con el perfil `mysql`:
   ```bash
   cd backend
   mvn spring-boot:run -Dspring-boot.run.profiles=mysql
   ```
   Define DB_USER y DB_PASSWORD antes de iniciar. DB_HOST, DB_PORT y DB_NAME son opcionales.

Para ver la base local (H2) mientras corre el backend: http://localhost:8080/h2-console
(JDBC URL: `jdbc:h2:file:./data/asistenciadb`, usuario `sa`, sin contraseña, ejecutando el backend desde la carpeta `backend`).

## Funcionalidades (según el alcance del proyecto)
- **Roles:** estudiante, docente y administrador, con autenticación JWT.
- **Cursos y matrícula masiva:** pega códigos o correos de todo el salón de una vez.
- **Sesiones:** clases (de un curso) o eventos abiertos a cualquier usuario.
- **QR dinámicos:** el código es un HMAC firmado con la sesión y la ventana de tiempo; cambia cada N segundos (configurable de 10 a 120). Una captura compartida deja de servir en segundos.
- **Validación en el servidor:** usuario, sesión abierta, matrícula en el curso, vigencia del código, y **un solo registro por usuario y sesión** (también garantizado con restricción única en la BD).
- **Presente / Tardanza / Falta:** según la tolerancia configurada; las faltas se calculan al cerrar.
- **Panel en vivo** con contadores, filtros, búsqueda y modo proyector; registro manual y corrección.
- **Reportes:** descarga CSV (compatible con Excel) y panel de estadísticas; historial para el estudiante.

## Seguridad del QR (resumen técnico)
`token = HMAC-SHA256(secretoDeLaSesión, idSesión + ":" + floor(tiempo / intervalo))`, truncado a 16 caracteres.
El servidor no guarda tokens: recalcula el de la ventana actual y el de la anterior (margen para quien escanea justo al cambiar).
El QR contiene la URL `http://<host>:4200/asistir?s=<idSesión>&t=<token>`.

## API (resumen)
| Método | Ruta | Rol |
|---|---|---|
| POST | `/api/auth/login`, `/api/auth/registro` | público |
| GET | `/api/dashboard` | todos |
| GET/POST | `/api/cursos` · GET `/api/cursos/{id}` · POST `/api/cursos/{id}/estudiantes` | docente/admin |
| GET/POST | `/api/sesiones` · POST `/api/sesiones/{id}/abrir` · `/cerrar` | docente/admin |
| GET | `/api/sesiones/{id}/live` · `/reporte.csv` | docente/admin |
| POST | `/api/asistencia/registrar` (`{sesionId, token}`) | autenticado |
| GET | `/api/asistencia/mis` | autenticado |
| GET/POST/PUT | `/api/usuarios` | admin |

## Mejoras futuras (del documento del proyecto)
Geolocalización, notificaciones, aplicación móvil y conexión con el sistema académico.

package com.unamba.asistencia.security;

import com.unamba.asistencia.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final SecretKey key;
    private final long horas;

    public JwtService(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.horas:12}") long horas) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.horas = horas;
    }

    public String generar(Usuario u) {
        long ahora = System.currentTimeMillis();
        return Jwts.builder()
            .subject(String.valueOf(u.getId()))
            .claim("rol", u.getRol().name())
            .issuedAt(new Date(ahora))
            .expiration(new Date(ahora + horas * 3600_000L))
            .signWith(key)
            .compact();
    }

    /** Devuelve el id del usuario o lanza excepción si el token no es válido/expiró. */
    public Long idDe(String token) {
        Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
        return Long.valueOf(c.getSubject());
    }
}

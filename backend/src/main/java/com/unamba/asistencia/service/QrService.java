package com.unamba.asistencia.service;

import static com.unamba.asistencia.dto.Dto.QrDto;

import com.unamba.asistencia.model.Sesion;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

/**
 * Códigos QR dinámicos: el token es un HMAC-SHA256 del id de la sesión y de la "ventana de tiempo" actual.
 * Cambia cada N segundos (intervalo de la sesión), por eso una captura de pantalla compartida deja de servir
 * en pocos segundos. No se guarda nada en la BD: el servidor recalcula y compara.
 */
@Service
public class QrService {

    public QrDto actual(Sesion s) {
        long ahora = Instant.now().getEpochSecond();
        int intervalo = s.getIntervaloQrSegundos();
        long ventana = ahora / intervalo;
        int restantes = (int) (intervalo - (ahora % intervalo));
        return new QrDto(token(s, ventana), restantes, intervalo);
    }

    /** Acepta el token de la ventana actual y el de la anterior (margen para quien escanea justo al cambiar). */
    public boolean valido(Sesion s, String token) {
        if (token == null || token.isBlank()) return false;
        long ventana = Instant.now().getEpochSecond() / s.getIntervaloQrSegundos();
        byte[] t = token.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(t, token(s, ventana).getBytes(StandardCharsets.UTF_8))
            || MessageDigest.isEqual(t, token(s, ventana - 1).getBytes(StandardCharsets.UTF_8));
    }

    private String token(Sesion s, long ventana) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(s.getSecreto().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] h = mac.doFinal((s.getId() + ":" + ventana).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(h).substring(0, 16);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo generar el código QR", e);
        }
    }
}

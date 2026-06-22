package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

/**
 * QR code de acesso publico a vitrine da mesa.
 *
 * url: URL completa codificada no QR (ex: https://app.menufacil.com/t/{slug}/{number}).
 * qrCodeBase64: PNG 256x256 em base64. Null enquanto a lib zxing nao for adicionada
 * ao pom.xml — frontend deve gerar o QR a partir da URL nesse caso.
 */
@Data
@Builder
public class TableQrCodeResponse {
    private String url;
    private String qrCodeBase64;
}

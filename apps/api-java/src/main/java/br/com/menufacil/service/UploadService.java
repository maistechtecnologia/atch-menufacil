package br.com.menufacil.service;

import br.com.menufacil.dto.UploadResponse;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

import java.io.IOException;
import java.net.URI;
import java.util.UUID;

/**
 * Servico de upload pra bucket S3-compativel.
 *
 * <p>Alvo de producao: DigitalOcean Spaces (endpoint
 * {@code https://<region>.digitaloceanspaces.com}). O mesmo codigo funciona
 * em AWS S3 puro quando {@code s3.endpoint} fica vazio — a SDK usa o endpoint
 * default da regiao informada em {@code s3.region}.</p>
 *
 * <p>Tolerancia a falha: a inicializacao do bean NUNCA derruba o
 * ApplicationContext. Se o storage estiver fora do ar (ex.: DNS quebrado,
 * credenciais erradas, dev sem rede), o {@code S3Client} fica
 * inicializado mas o ping inicial loga WARN e o
 * {@link br.com.menufacil.config.observability.health.S3StorageHealthIndicator}
 * reporta DOWN. Endpoints de upload retornam 500 sob essa condicao.</p>
 */
@Slf4j
@Service
public class UploadService {

    private final String endpoint;
    private final String region;
    private final String accessKey;
    private final String secretKey;
    private final String bucket;
    private final String publicUrl;
    private final boolean pathStyleAccess;
    private final boolean autoCreateBucket;

    private S3Client s3Client;

    public UploadService(
            @Value("${s3.endpoint:}") String endpoint,
            @Value("${s3.region:us-east-1}") String region,
            @Value("${s3.access-key:}") String accessKey,
            @Value("${s3.secret-key:}") String secretKey,
            @Value("${s3.bucket:}") String bucket,
            @Value("${s3.public-url:}") String publicUrl,
            @Value("${s3.path-style-access:false}") boolean pathStyleAccess,
            @Value("${s3.auto-create-bucket:false}") boolean autoCreateBucket) {
        this.endpoint = endpoint;
        this.region = region;
        this.accessKey = accessKey;
        this.secretKey = secretKey;
        this.bucket = bucket;
        this.publicUrl = publicUrl;
        this.pathStyleAccess = pathStyleAccess;
        this.autoCreateBucket = autoCreateBucket;
    }

    @PostConstruct
    public void init() {
        S3ClientBuilder builder = S3Client.builder()
                .region(Region.of(region))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(
                                accessKey == null ? "" : accessKey,
                                secretKey == null ? "" : secretKey)))
                .serviceConfiguration(S3Configuration.builder()
                        .pathStyleAccessEnabled(pathStyleAccess)
                        .build())
                .httpClient(UrlConnectionHttpClient.create());

        // Endpoint vazio = AWS S3 real (SDK usa o endpoint default da regiao).
        // Endpoint preenchido = Spaces / MinIO / qualquer S3-compat.
        if (endpoint != null && !endpoint.isBlank()) {
            builder.endpointOverride(URI.create(endpoint));
        }

        this.s3Client = builder.build();

        // Ping inicial — toleramos qualquer falha aqui pra nao derrubar a app.
        verifyBucketAccessOrLog();
    }

    private void verifyBucketAccessOrLog() {
        if (bucket == null || bucket.isBlank()) {
            log.warn("s3.bucket nao configurado — uploads vao falhar com 500 ate o env var ser setado");
            return;
        }
        try {
            s3Client.headBucket(HeadBucketRequest.builder().bucket(bucket).build());
            log.info("Bucket S3 '{}' acessivel", bucket);
        } catch (SdkException e) {
            if (autoCreateBucket) {
                tryCreateBucket();
            } else {
                log.warn("Bucket S3 '{}' nao acessivel ({}). Health indicator vai reportar DOWN. " +
                        "Em prod, crie o bucket manualmente via Spaces/AWS UI.",
                        bucket, e.getMessage());
            }
        }
    }

    private void tryCreateBucket() {
        try {
            s3Client.createBucket(CreateBucketRequest.builder().bucket(bucket).build());
            log.info("Bucket S3 '{}' criado (s3.auto-create-bucket=true)", bucket);
        } catch (SdkException ex) {
            log.warn("Nao foi possivel criar o bucket S3 '{}': {}", bucket, ex.getMessage());
        }
    }

    /**
     * Faz upload de um arquivo para o bucket S3 configurado.
     * O nome do arquivo é gerado via UUID preservando a extensão original.
     */
    public UploadResponse uploadFile(MultipartFile file) {
        String originalName = file.getOriginalFilename();
        String extension = extractExtension(originalName);
        String filename = UUID.randomUUID().toString() + extension;
        String key = "uploads/" + filename;

        try {
            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .contentType(file.getContentType())
                    .contentLength(file.getSize())
                    .build();

            s3Client.putObject(request, RequestBody.fromBytes(file.getBytes()));
        } catch (IOException e) {
            log.error("Erro ao ler bytes do arquivo enviado", e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Falha ao processar o arquivo enviado");
        } catch (S3Exception e) {
            log.error("Erro ao enviar arquivo para o bucket {}: {}", bucket, e.getMessage());
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Falha ao enviar o arquivo para o armazenamento");
        }

        String url = buildPublicUrl(key);
        log.info("Arquivo enviado com sucesso: {} ({} bytes)", url, file.getSize());

        return UploadResponse.builder()
                .url(url)
                .filename(filename)
                .size(file.getSize())
                .build();
    }

    /**
     * Monta a URL publica do objeto. Prioriza {@code s3.public-url} (CDN do Spaces
     * ou CloudFront), caindo no endpoint+bucket quando ausente. Path-style
     * coloca o bucket no path; virtual-host coloca no subdomain.
     */
    private String buildPublicUrl(String key) {
        if (publicUrl != null && !publicUrl.isBlank()) {
            return stripTrailingSlash(publicUrl) + "/" + key;
        }
        if (endpoint == null || endpoint.isBlank()) {
            // AWS S3 sem CDN — formato virtual-host padrao.
            return "https://" + bucket + ".s3." + region + ".amazonaws.com/" + key;
        }
        // S3-compat (Spaces/MinIO) — respeita o estilo configurado.
        String base = stripTrailingSlash(endpoint);
        if (pathStyleAccess) {
            return base + "/" + bucket + "/" + key;
        }
        // Virtual-host style: bucket vira subdomain.
        URI ep = URI.create(base);
        return ep.getScheme() + "://" + bucket + "." + ep.getHost()
                + (ep.getPort() > 0 ? ":" + ep.getPort() : "")
                + "/" + key;
    }

    private String stripTrailingSlash(String s) {
        return s.endsWith("/") ? s.substring(0, s.length() - 1) : s;
    }

    private String extractExtension(String filename) {
        if (filename == null) {
            return "";
        }
        int dot = filename.lastIndexOf('.');
        if (dot < 0) {
            return "";
        }
        return filename.substring(dot);
    }

    // Utilizado apenas em testes para injetar S3Client mockado
    void setS3Client(S3Client s3Client) {
        this.s3Client = s3Client;
    }

    /**
     * Acesso público ao S3Client subjacente.
     * Usado pelo {@code S3StorageHealthIndicator} para validar conectividade.
     */
    public S3Client getS3Client() {
        return s3Client;
    }
}

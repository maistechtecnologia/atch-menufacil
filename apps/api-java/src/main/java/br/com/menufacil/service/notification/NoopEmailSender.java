package br.com.menufacil.service.notification;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * Implementação stub de {@link EmailSender} para ambientes sem SES configurado
 * (dev local, testes, ou produção com AWS_SES_ENABLED=false).
 *
 * <p>Mutuamente exclusivo com {@link SesEmailSender} via {@code aws.ses.enabled}:
 * quando false (ou ausente) este aqui sobe; quando true, o SesEmailSender
 * assume. {@code @ConditionalOnMissingBean} em classe @Service tem timing
 * imprevisivel — a flag explicita evita corridas de ordem de carregamento.</p>
 *
 * Apenas loga a tentativa de envio — não dispara email real.
 */
@Slf4j
@Service
@ConditionalOnProperty(value = "aws.ses.enabled", havingValue = "false", matchIfMissing = true)
public class NoopEmailSender implements EmailSender {

    @Override
    public void send(String to, String subject, String body) {
        log.info("EMAIL [stub] to={} subject={}", to, subject);
    }
}

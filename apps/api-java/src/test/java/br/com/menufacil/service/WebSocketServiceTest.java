package br.com.menufacil.service;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class WebSocketServiceTest {

    @Mock private SimpMessagingTemplate messagingTemplate;

    private WebSocketService webSocketService;
    private final UUID tenantId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        webSocketService = new WebSocketService(messagingTemplate);
    }

    @AfterEach
    void tearDown() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void shouldEnviarNaHoraForaDeTransacao() {
        webSocketService.notifyNewOrder(tenantId, UUID.randomUUID(), 7);

        verify(messagingTemplate).convertAndSend(eq("/topic/tenant/" + tenantId), any(Object.class));
    }

    @Test
    void shouldEsperarOCommitDentroDeTransacao() {
        TransactionSynchronizationManager.initSynchronization();

        webSocketService.notifyNewOrder(tenantId, UUID.randomUUID(), 7);
        verify(messagingTemplate, never()).convertAndSend(any(String.class), any(Object.class));

        TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);
        verify(messagingTemplate).convertAndSend(eq("/topic/tenant/" + tenantId), any(Object.class));
    }

    @Test
    void shouldNaoEnviarQuandoATransacaoNaoConfirma() {
        TransactionSynchronizationManager.initSynchronization();

        webSocketService.notifyOrderUpdate(tenantId, UUID.randomUUID(), "cancelled");
        TransactionSynchronizationManager.getSynchronizations()
                .forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));

        verify(messagingTemplate, never()).convertAndSend(any(String.class), any(Object.class));
    }
}

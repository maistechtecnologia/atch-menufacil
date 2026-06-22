package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class OrderPerformanceStatsResponse {

    private int periodDays;
    private int totalCompleted;
    private int avgTotalTime;
    private int avgWaitTime;
    private int avgPrepTime;
    private int avgDeliveryTime;
    private int fastestOrder;
    private int slowestOrder;
    private List<OrderRankingItem> rankingFastest;
    private List<OrderRankingItem> rankingSlowest;

    @Data
    @Builder
    public static class OrderRankingItem {
        private Integer orderNumber;
        private int totalTime;
        private LocalDateTime createdAt;
    }
}

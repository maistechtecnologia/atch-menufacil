package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class OrderPerformanceStatsResponse {

    @JsonProperty("period_days")
    private int periodDays;

    @JsonProperty("total_completed")
    private int totalCompleted;

    @JsonProperty("avg_total_time")
    private int avgTotalTime;

    @JsonProperty("avg_wait_time")
    private int avgWaitTime;

    @JsonProperty("avg_prep_time")
    private int avgPrepTime;

    @JsonProperty("avg_delivery_time")
    private int avgDeliveryTime;

    @JsonProperty("fastest_order")
    private int fastestOrder;

    @JsonProperty("slowest_order")
    private int slowestOrder;

    @JsonProperty("ranking_fastest")
    private List<OrderRankingItem> rankingFastest;

    @JsonProperty("ranking_slowest")
    private List<OrderRankingItem> rankingSlowest;

    @Data
    @Builder
    public static class OrderRankingItem {
        @JsonProperty("order_number")
        private Integer orderNumber;

        @JsonProperty("total_time")
        private int totalTime;

        @JsonProperty("created_at")
        private LocalDateTime createdAt;
    }
}

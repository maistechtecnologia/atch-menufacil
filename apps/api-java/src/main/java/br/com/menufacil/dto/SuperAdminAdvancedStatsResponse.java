package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class SuperAdminAdvancedStatsResponse {

    private NewTenantsStats newTenants;
    private ChurnedTenantsStats churnedTenants;
    private List<MrrByDay> mrrByDay;
    private List<PlanDistribution> planDistribution;
    private List<RecentSignup> recentSignups;

    @Data
    @Builder
    public static class NewTenantsStats {
        private long current;
        private long previous;
        private double change;
    }

    @Data
    @Builder
    public static class ChurnedTenantsStats {
        private long current;
        private long previous;
        private double change;
    }

    @Data
    @Builder
    public static class MrrByDay {
        private String date;
        private long newTenants;
        private BigDecimal newMrr;
    }

    @Data
    @Builder
    public static class PlanDistribution {
        private String planName;
        private BigDecimal planPrice;
        private long tenantCount;
        private BigDecimal monthlyRevenue;
    }

    @Data
    @Builder
    public static class RecentSignup {
        private UUID id;
        private String name;
        private String slug;
        private String plan;
        private BigDecimal planPrice;
        private LocalDateTime createdAt;
    }
}

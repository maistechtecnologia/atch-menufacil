package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class LoginResponse {
    private UserData user;
    private String accessToken;
    private String refreshToken;
    private String tenantSlug;
    private List<String> modules;
    private List<String> permissions;
    private PlanData plan;

    @Data
    @Builder
    public static class UserData {
        private String id;
        private String name;
        private String email;
        private String systemRole;
        private String role;
        private String tenantId;
    }

    @Data
    @Builder
    public static class PlanData {
        private String id;
        private String name;
    }
}

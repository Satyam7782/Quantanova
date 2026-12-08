package edu.mru.quantanova.service;

import edu.mru.quantanova.repository.SystemSettingRepository;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class SystemStatusService {

    private final SystemSettingRepository settingRepository;

    @Value("${app.membership.fee-enabled:false}")
    private boolean membershipFeeEnabledDefault;

    public SystemStatusService(SystemSettingRepository settingRepository) {
        this.settingRepository = settingRepository;
    }

    public Map<String, Object> getPublicRuntimeStatus() {
        boolean feeEnabled = settingRepository.findById("membership_fee_enabled")
                .map(s -> Boolean.parseBoolean(s.getSettingValue()))
                .orElse(membershipFeeEnabledDefault);

        return Map.of(
                "service", "mru-quantanova-backend",
                "status", "UP",
                "membershipFeeEnabled", feeEnabled
        );
    }
}

package com.angela.receiptscanner.config;

import com.angela.receiptscanner.service.R2StorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class R2StartupLogger {

    private static final Logger log = LoggerFactory.getLogger(R2StartupLogger.class);

    private final R2StorageService r2StorageService;

    public R2StartupLogger(R2StorageService r2StorageService) {
        this.r2StorageService = r2StorageService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void logR2Status() {
        if (r2StorageService.isConfigured()) {
            log.info("Cloudflare R2 is configured and ready for receipt image uploads.");
        } else {
            log.warn(
                "Cloudflare R2 is NOT configured. Set R2_ENDPOINT, R2_ACCESS_KEY_ID, "
                    + "R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME, then restart the server."
            );
        }
    }
}

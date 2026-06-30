package com.angela.receiptscanner.controller;

import com.angela.receiptscanner.dto.ReceiptResponse;
import com.angela.receiptscanner.service.ReceiptProcessingService;
import com.angela.receiptscanner.service.R2StorageService;
import com.angela.receiptscanner.service.ReceiptStorageService;
import com.angela.receiptscanner.service.ReceiptStorageService.ReceiptNotFoundException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ReceiptController {

    private final ReceiptProcessingService receiptProcessingService;
    private final ReceiptStorageService receiptStorageService;
    private final R2StorageService r2StorageService;

    public ReceiptController(
        ReceiptProcessingService receiptProcessingService,
        ReceiptStorageService receiptStorageService,
        R2StorageService r2StorageService
    ) {
        this.receiptProcessingService = receiptProcessingService;
        this.receiptStorageService = receiptStorageService;
        this.r2StorageService = r2StorageService;
    }

    @GetMapping("/receipts")
    public List<ReceiptResponse> listReceipts() {
        return receiptStorageService.findAll();
    }

    @GetMapping("/receipts/{id}")
    public ReceiptResponse getReceipt(@PathVariable Long id) {
        return receiptStorageService.findById(id);
    }

    @PostMapping(
        value = "/process-receipt",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
        produces = MediaType.APPLICATION_JSON_VALUE
    )
    public ResponseEntity<?> processReceipt(@RequestParam("image") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity
                .badRequest()
                .body(Map.of("error", "No image file provided."));
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            return ResponseEntity
                .badRequest()
                .body(Map.of("error", "Uploaded file must be an image (JPEG, PNG, WEBP, etc.)."));
        }

        try {
            byte[] imageBytes = file.getBytes();
            var parsed = receiptProcessingService.processReceipt(imageBytes, contentType);
            String imageKey = r2StorageService.uploadReceiptImage(
                imageBytes,
                contentType,
                file.getOriginalFilename()
            );
            ReceiptResponse saved = receiptStorageService.save(parsed, imageKey);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity
                .internalServerError()
                .body(Map.of("error", formatError(e)));
        }
    }

    private static String formatError(Exception e) {
        StringBuilder message = new StringBuilder();
        Throwable current = e;
        while (current != null) {
            if (!message.isEmpty()) {
                message.append(" | ");
            }
            message.append(current.getMessage() != null ? current.getMessage() : current.getClass().getSimpleName());
            current = current.getCause();
        }
        return message.toString();
    }

    @ExceptionHandler(ReceiptNotFoundException.class)
    public ResponseEntity<Void> handleNotFound(ReceiptNotFoundException e) {
        return ResponseEntity.notFound().build();
    }
}

package com.angela.receiptscanner.service;

import com.angela.receiptscanner.dto.ReceiptResponse;
import com.angela.receiptscanner.model.ParsedReceipt;
import com.angela.receiptscanner.repository.ReceiptRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;

@Service
public class ReceiptStorageService {

    private static final DateTimeFormatter ISO_DATE = DateTimeFormatter.ISO_LOCAL_DATE;

    private final ReceiptRepository receiptRepository;

    public ReceiptStorageService(ReceiptRepository receiptRepository) {
        this.receiptRepository = receiptRepository;
    }

    public ReceiptResponse save(ParsedReceipt parsed) {
        return receiptRepository.insert(parsed, parseDate(parsed.getDate()));
    }

    public List<ReceiptResponse> findAll() {
        return receiptRepository.findAll();
    }

    public ReceiptResponse findById(Long id) {
        return receiptRepository.findById(id)
            .orElseThrow(() -> new ReceiptNotFoundException(id));
    }

    private LocalDate parseDate(String raw) {
        if (raw == null || raw.isBlank()) {
            return LocalDate.now();
        }
        try {
            return LocalDate.parse(raw.trim(), ISO_DATE);
        } catch (DateTimeParseException e) {
            return LocalDate.now();
        }
    }

    public static class ReceiptNotFoundException extends RuntimeException {
        public ReceiptNotFoundException(Long id) {
            super("Receipt not found: " + id);
        }
    }
}

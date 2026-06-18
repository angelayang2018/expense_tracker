package com.angela.receiptscanner.service;

import com.angela.receiptscanner.model.ParsedReceipt;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class ReceiptProcessingServiceJsonTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void readValueCoercesNumericLineItemFields() throws Exception {
        ParsedReceipt receipt = objectMapper.readValue("""
            {
              "merchant": "Test Store",
              "date": "2026-06-17",
              "amount": 12.5,
              "lineItems": [
                {
                  "description": "Milk",
                  "quantity": 2,
                  "unitPrice": 3.99,
                  "amount": 7.98
                }
              ]
            }
            """, ParsedReceipt.class);

        assertEquals("Test Store", receipt.getMerchant());
        assertEquals(12.5, receipt.getAmount());
        assertNotNull(receipt.getLineItems());
        assertEquals("2", receipt.getLineItems().get(0).getQuantity());
        assertEquals("3.99", receipt.getLineItems().get(0).getUnitPrice());
        assertEquals("7.98", receipt.getLineItems().get(0).getAmount());
    }
}

package com.angela.receiptscanner.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Builder;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
public class ReceiptResponse {

    private Long id;
    private String merchant;
    private String date;
    private Double amount;
    private Double tax;
    private Double tip;
    private String currency;
    private String paymentType;
    private String category;
    private String imageUrl;

    @JsonIgnore
    private String imageKey;

    @Builder.Default
    private int items = 0;

    @Builder.Default
    private List<LineItemResponse> lineItems = new ArrayList<>();

    @Data
    @Builder
    public static class LineItemResponse {
        private Long id;
        private String description;
        private String quantity;
        private String unitPrice;
        private String amount;
    }
}

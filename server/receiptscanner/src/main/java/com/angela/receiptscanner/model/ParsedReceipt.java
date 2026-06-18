package com.angela.receiptscanner.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;


@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class ParsedReceipt {

    private String merchant;
    private String date;
    private Double amount;
    private Double tax;
    private Double tip;
    private String currency;
    private String paymentType;
    private List<LineItem> lineItems;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class LineItem {
        private String description;
        private String quantity;
        private String unitPrice;
        private String amount;
    }
}

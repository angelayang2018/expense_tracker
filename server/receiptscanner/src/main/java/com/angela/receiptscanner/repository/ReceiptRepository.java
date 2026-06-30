package com.angela.receiptscanner.repository;

import com.angela.receiptscanner.dto.ReceiptResponse;
import com.angela.receiptscanner.model.ParsedReceipt;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.ResultSetExtractor;
import org.springframework.stereotype.Repository;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class ReceiptRepository {

    private static final String INSERT_RECEIPT = """
        INSERT INTO receipts (
            merchant, receipt_date, amount, tax, tip, currency, payment_type, category, image_key
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING id
        """;

    private static final String INSERT_LINE_ITEM = """
        INSERT INTO line_items (
            receipt_id, description, quantity, unit_price, amount
        ) VALUES (?, ?, ?, ?, ?)
        """;

    private static final String SELECT_RECEIPTS = """
        SELECT
            r.id,
            r.merchant,
            r.receipt_date,
            r.amount,
            r.tax,
            r.tip,
            r.currency,
            r.payment_type,
            r.category,
            r.image_key,
            li.id AS line_item_id,
            li.description AS line_item_description,
            li.quantity AS line_item_quantity,
            li.unit_price AS line_item_unit_price,
            li.amount AS line_item_amount
        FROM receipts r
        LEFT JOIN line_items li ON li.receipt_id = r.id
        """;

    private static final String ORDER_BY_CREATED = " ORDER BY r.created_at DESC, li.id ASC";

    private final JdbcTemplate jdbc;

    public ReceiptRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public ReceiptResponse insert(ParsedReceipt parsed, LocalDate receiptDate, String imageKey) {
        Number receiptId = jdbc.queryForObject(
            INSERT_RECEIPT,
            Number.class,
            parsed.getMerchant(),
            Date.valueOf(receiptDate),
            parsed.getAmount(),
            parsed.getTax(),
            parsed.getTip(),
            parsed.getCurrency(),
            parsed.getPaymentType(),
            "Other",
            imageKey
        );

        if (parsed.getLineItems() != null) {
            for (ParsedReceipt.LineItem item : parsed.getLineItems()) {
                jdbc.update(
                    INSERT_LINE_ITEM,
                    receiptId.longValue(),
                    item.getDescription(),
                    toSqlString(item.getQuantity()),
                    toSqlString(item.getUnitPrice()),
                    toSqlString(item.getAmount())
                );
            }
        }

        return findById(receiptId.longValue()).orElseThrow();
    }

    public List<ReceiptResponse> findAll() {
        return queryReceipts(SELECT_RECEIPTS + ORDER_BY_CREATED);
    }

    public Optional<ReceiptResponse> findById(Long id) {
        List<ReceiptResponse> receipts = queryReceipts(
            SELECT_RECEIPTS + " WHERE r.id = ?" + ORDER_BY_CREATED,
            id
        );
        return receipts.stream().findFirst();
    }

    private List<ReceiptResponse> queryReceipts(String sql, Object... args) {
        ResultSetExtractor<List<ReceiptResponse>> extractor = rs -> {
            Map<Long, ReceiptResponse> receiptsById = new LinkedHashMap<>();

            while (rs.next()) {
                Long receiptId = rs.getLong("id");
                ReceiptResponse receipt = receiptsById.get(receiptId);
                if (receipt == null) {
                    receipt = mapReceiptRow(rs, receiptId);
                    receiptsById.put(receiptId, receipt);
                }

                Long lineItemId = readNullableLong(rs, "line_item_id");
                if (lineItemId != null) {
                    receipt.getLineItems().add(mapLineItemRow(rs, lineItemId));
                }
            }

            List<ReceiptResponse> receipts = new ArrayList<>(receiptsById.values());
            receipts.forEach(receipt -> receipt.setItems(receipt.getLineItems().size()));
            return receipts;
        };

        if (args.length == 0) {
            return jdbc.query(sql, extractor);
        }
        return jdbc.query(sql, extractor, args);
    }

    private static ReceiptResponse mapReceiptRow(ResultSet rs, Long receiptId) throws SQLException {
        return ReceiptResponse.builder()
            .id(receiptId)
            .merchant(rs.getString("merchant"))
            .date(toDateString(rs.getDate("receipt_date")))
            .amount(getNullableDouble(rs, "amount"))
            .tax(getNullableDouble(rs, "tax"))
            .tip(getNullableDouble(rs, "tip"))
            .currency(rs.getString("currency"))
            .paymentType(rs.getString("payment_type"))
            .category(rs.getString("category"))
            .imageKey(rs.getString("image_key"))
            .lineItems(new ArrayList<>())
            .build();
    }

    private static ReceiptResponse.LineItemResponse mapLineItemRow(ResultSet rs, Long lineItemId)
        throws SQLException {
        return ReceiptResponse.LineItemResponse.builder()
            .id(lineItemId)
            .description(rs.getString("line_item_description"))
            .quantity(readNullableString(rs, "line_item_quantity"))
            .unitPrice(readNullableString(rs, "line_item_unit_price"))
            .amount(readNullableString(rs, "line_item_amount"))
            .build();
    }

    private static String readNullableString(ResultSet rs, String column) throws SQLException {
        Object value = rs.getObject(column);
        return value == null ? null : String.valueOf(value);
    }

    private static String toSqlString(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static Long readNullableLong(ResultSet rs, String column) throws SQLException {
        long value = rs.getLong(column);
        return rs.wasNull() ? null : value;
    }

    private static String toDateString(Date date) {
        return date != null ? date.toLocalDate().toString() : null;
    }

    private static Double getNullableDouble(ResultSet rs, String column) throws SQLException {
        double value = rs.getDouble(column);
        return rs.wasNull() ? null : value;
    }
}

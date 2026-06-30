package com.angela.receiptscanner.service;

import com.angela.receiptscanner.model.ParsedReceipt;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * Extracts receipt text with Cloud Vision API, then structures it with Gemini.
 *
 * Docs:
 *   https://cloud.google.com/vision/docs/ocr
 *   https://ai.google.dev/gemini-api/docs/text-generation
 */
@Service
public class ReceiptProcessingService {

    private static final String VISION_URL =
        "https://vision.googleapis.com/v1/images:annotate?key=";

    private static final String GEMINI_URL_TEMPLATE =
        "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=";

    private static final String EXTRACTION_PROMPT = """
        Extract receipt information from the OCR text below.
        Return JSON matching this schema exactly:
        {
          "merchant": string or null,
          "date": "YYYY-MM-DD" or null,
          "amount": number or null,
          "tax": number or null,
          "tip": number or null,
          "currency": string or null,
          "paymentType": string or null,
          "lineItems": [
            {
              "description": string or null,
              "quantity": string or null,
              "unitPrice": string or null,
              "amount": string or null
            }
          ]
        }

        Rules:
        - Use null for fields that are not present in the receipt.
        - amount, tax, and tip must be numeric (no currency symbols).
        - date must be ISO-8601 (YYYY-MM-DD) when possible.
        - lineItems should list individual purchased items when available.

        OCR text:
        %s
        """;

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String visionApiKey;
    private final String geminiApiKey;
    private final String geminiModel;

    public ReceiptProcessingService(
        ObjectMapper objectMapper,
        @Value("${google.vision.api.key:}") String visionApiKey,
        @Value("${google.gemini.api.key:}") String geminiApiKey,
        @Value("${google.gemini.model:gemini-2.5-flash}") String geminiModel
    ) {
        this.objectMapper = objectMapper;
        this.restClient = RestClient.create();
        this.visionApiKey = visionApiKey;
        this.geminiApiKey = geminiApiKey;
        this.geminiModel = geminiModel;
    }

    public ParsedReceipt processReceipt(MultipartFile file) throws IOException {
        return processReceipt(file.getBytes(), file.getContentType());
    }

    public ParsedReceipt processReceipt(byte[] imageBytes, String contentType) throws IOException {
        if (visionApiKey == null || visionApiKey.isBlank()) {
            throw new IllegalStateException(
                "GOOGLE_VISION_API_KEY is not set. Add it to your environment or IDE run configuration."
            );
        }
        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            throw new IllegalStateException(
                "GOOGLE_GEMINI_API_KEY is not set. Add it to your environment or IDE run configuration."
            );
        }
        String ocrText = extractTextWithVision(imageBytes);
        if (ocrText == null || ocrText.isBlank()) {
            throw new IOException("No text detected in the receipt image.");
        }
        return formatWithGemini(ocrText);
    }

    private String extractTextWithVision(byte[] imageBytes) throws IOException {
        String base64 = Base64.getEncoder().encodeToString(imageBytes);

        Map<String, Object> requestBody = Map.of(
            "requests", List.of(
                Map.of(
                    "image", Map.of("content", base64),
                    "features", List.of(
                        Map.of("type", "DOCUMENT_TEXT_DETECTION")
                    )
                )
            )
        );

        JsonNode response = postJson(VISION_URL + visionApiKey, requestBody);

        if (response == null) {
            throw new IOException("Empty response from Cloud Vision API.");
        }

        JsonNode error = response.path("error");
        if (!error.isMissingNode()) {
            throw new IOException("Cloud Vision API error: " + error.path("message").asString());
        }

        JsonNode responses = response.path("responses");
        if (!responses.isArray() || responses.isEmpty()) {
            throw new IOException("Cloud Vision API returned no results.");
        }

        JsonNode first = responses.get(0);
        JsonNode responseError = first.path("error");
        if (!responseError.isMissingNode()) {
            throw new IOException("Cloud Vision API error: " + responseError.path("message").asString());
        }

        String fullText = first.path("fullTextAnnotation").path("text").asString(null);
        if (fullText != null && !fullText.isBlank()) {
            return fullText;
        }

        return first.path("textAnnotations").path(0).path("description").asString(null);
    }

    private ParsedReceipt formatWithGemini(String ocrText) throws IOException {
        Map<String, Object> requestBody = Map.of(
            "contents", List.of(
                Map.of(
                    "parts", List.of(
                        Map.of("text", EXTRACTION_PROMPT.formatted(ocrText))
                    )
                )
            ),
            "generationConfig", Map.of(
                "responseMimeType", "application/json",
                "temperature", 0.1
            )
        );

        String url = GEMINI_URL_TEMPLATE.formatted(geminiModel) + geminiApiKey;

        JsonNode response = postJson(url, requestBody);

        if (response == null) {
            throw new IOException("Empty response from Gemini API.");
        }

        JsonNode error = response.path("error");
        if (!error.isMissingNode()) {
            throw new IOException("Gemini API error: " + error.path("message").asString());
        }

        JsonNode candidates = response.path("candidates");
        if (!candidates.isArray() || candidates.isEmpty()) {
            throw new IOException("Gemini API returned no candidates.");
        }

        String jsonText = candidates
            .get(0)
            .path("content")
            .path("parts")
            .path(0)
            .path("text")
            .asString(null);

        if (jsonText == null || jsonText.isBlank()) {
            throw new IOException("Gemini API returned empty content.");
        }

        return mapToReceipt(objectMapper.readTree(jsonText));
    }

    private JsonNode postJson(String url, Object body) throws IOException {
        try {
            return restClient.post()
                .uri(url)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class);
        } catch (RestClientResponseException e) {
            throw new IOException(extractApiErrorMessage(e));
        }
    }

    private String extractApiErrorMessage(RestClientResponseException e) {
        String responseBody = e.getResponseBodyAsString();
        if (responseBody != null && !responseBody.isBlank()) {
            try {
                JsonNode node = objectMapper.readTree(responseBody);
                JsonNode message = node.path("error").path("message");
                if (!message.isMissingNode() && !message.asString().isBlank()) {
                    return message.asString();
                }
            } catch (Exception ignored) {
                // Fall through to generic message below.
            }
        }
        return "Request failed with status " + e.getStatusCode().value();
    }

    private ParsedReceipt mapToReceipt(JsonNode node) {
        return ParsedReceipt.builder()
            .merchant(textOrNull(node, "merchant"))
            .date(textOrNull(node, "date"))
            .amount(doubleOrNull(node, "amount"))
            .tax(doubleOrNull(node, "tax"))
            .tip(doubleOrNull(node, "tip"))
            .currency(textOrNull(node, "currency"))
            .paymentType(textOrNull(node, "paymentType"))
            .lineItems(extractLineItems(node.path("lineItems")))
            .build();
    }

    private List<ParsedReceipt.LineItem> extractLineItems(JsonNode lineItemsNode) {
        if (!lineItemsNode.isArray()) {
            return Collections.emptyList();
        }

        return java.util.stream.StreamSupport.stream(lineItemsNode.spliterator(), false)
            .map(item -> ParsedReceipt.LineItem.builder()
                .description(textOrNull(item, "description"))
                .quantity(textOrNull(item, "quantity"))
                .unitPrice(textOrNull(item, "unitPrice"))
                .amount(textOrNull(item, "amount"))
                .build())
            .toList();
    }

    private String textOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isNull() || value.isMissingNode()) {
            return null;
        }
        String text = value.asString(null);
        return (text == null || text.isBlank()) ? null : text;
    }

    private Double doubleOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isNull() || value.isMissingNode()) {
            return null;
        }
        if (value.isNumber()) {
            return value.doubleValue();
        }
        String text = value.asString(null);
        if (text == null || text.isBlank()) {
            return null;
        }
        try {
            String cleaned = text.replaceAll("[^0-9.-]", "");
            return cleaned.isEmpty() ? null : Double.parseDouble(cleaned);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}

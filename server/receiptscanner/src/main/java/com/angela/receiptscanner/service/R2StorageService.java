package com.angela.receiptscanner.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.net.URI;
import java.util.Locale;
import java.util.UUID;

@Service
public class R2StorageService {

    private final String endpoint;
    private final String accessKeyId;
    private final String secretAccessKey;
    private final String bucketName;
    private final String publicUrl;

    public R2StorageService(
        @Value("${r2.endpoint:}") String endpoint,
        @Value("${r2.access-key-id:}") String accessKeyId,
        @Value("${r2.secret-access-key:}") String secretAccessKey,
        @Value("${r2.bucket-name:}") String bucketName,
        @Value("${r2.public-url:}") String publicUrl
    ) {
        this.endpoint = endpoint;
        this.accessKeyId = accessKeyId;
        this.secretAccessKey = secretAccessKey;
        this.bucketName = bucketName;
        this.publicUrl = publicUrl;
    }

    public String uploadReceiptImage(MultipartFile file) throws IOException {
        return uploadReceiptImage(file.getBytes(), file.getContentType(), file.getOriginalFilename());
    }

    public String uploadReceiptImage(byte[] imageBytes, String contentType, String originalFilename)
        throws IOException {
        validateConfig();

        if (imageBytes == null || imageBytes.length == 0) {
            throw new IOException("Receipt image is empty and cannot be uploaded to R2.");
        }

        String extension = extensionFor(contentType, originalFilename);
        String objectKey = "receipts/" + UUID.randomUUID() + extension;

        PutObjectRequest request = PutObjectRequest.builder()
            .bucket(bucketName)
            .key(objectKey)
            .contentType(contentType != null ? contentType : "application/octet-stream")
            .build();

        try (S3Client client = createClient()) {
            client.putObject(request, RequestBody.fromBytes(imageBytes));
        } catch (software.amazon.awssdk.services.s3.model.S3Exception e) {
            throw new IOException(
                "R2 upload failed for bucket '" + bucketName + "': " + e.awsErrorDetails().errorMessage(),
                e
            );
        }

        return objectKey;
    }

    public boolean isConfigured() {
        return endpoint != null && !endpoint.isBlank()
            && accessKeyId != null && !accessKeyId.isBlank()
            && secretAccessKey != null && !secretAccessKey.isBlank()
            && bucketName != null && !bucketName.isBlank();
    }

    public String resolveImageUrl(String imageKey) {
        if (imageKey == null || imageKey.isBlank() || publicUrl == null || publicUrl.isBlank()) {
            return null;
        }

        String base = publicUrl.endsWith("/")
            ? publicUrl.substring(0, publicUrl.length() - 1)
            : publicUrl;
        return base + "/" + imageKey;
    }

    private void validateConfig() {
        if (endpoint == null || endpoint.isBlank()) {
            throw new IllegalStateException("R2_ENDPOINT is not set.");
        }
        if (accessKeyId == null || accessKeyId.isBlank()) {
            throw new IllegalStateException("R2_ACCESS_KEY_ID is not set.");
        }
        if (secretAccessKey == null || secretAccessKey.isBlank()) {
            throw new IllegalStateException("R2_SECRET_ACCESS_KEY is not set.");
        }
        if (bucketName == null || bucketName.isBlank()) {
            throw new IllegalStateException("R2_BUCKET_NAME is not set.");
        }
    }

    private S3Client createClient() {
        return S3Client.builder()
            .endpointOverride(URI.create(endpoint))
            .region(Region.of("auto"))
            .credentialsProvider(
                StaticCredentialsProvider.create(
                    AwsBasicCredentials.create(accessKeyId, secretAccessKey)
                )
            )
            .serviceConfiguration(
                S3Configuration.builder()
                    .pathStyleAccessEnabled(true)
                    .build()
            )
            .build();
    }

    private static String extensionFor(String contentType, String originalFilename) {
        if (contentType != null) {
            return switch (contentType.toLowerCase(Locale.ROOT)) {
                case "image/jpeg", "image/jpg" -> ".jpg";
                case "image/png" -> ".png";
                case "image/webp" -> ".webp";
                case "image/gif" -> ".gif";
                case "image/heic" -> ".heic";
                case "image/heif" -> ".heif";
                default -> extensionFromFilename(originalFilename);
            };
        }
        return extensionFromFilename(originalFilename);
    }

    private static String extensionFromFilename(String filename) {
        if (filename == null || !filename.contains(".")) {
            return ".jpg";
        }
        return filename.substring(filename.lastIndexOf('.')).toLowerCase(Locale.ROOT);
    }
}

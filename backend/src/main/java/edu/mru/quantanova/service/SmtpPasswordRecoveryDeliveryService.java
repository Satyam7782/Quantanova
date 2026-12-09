package edu.mru.quantanova.service;

import edu.mru.quantanova.entity.User;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Standard JDK SMTP delivery service requiring zero external dependencies or paid APIs.
 * Remains strictly disabled until approved institutional SMTP settings are configured.
 */
@Service
public class SmtpPasswordRecoveryDeliveryService implements PasswordRecoveryDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(SmtpPasswordRecoveryDeliveryService.class);
    private static final int TIMEOUT_MS = 5000;

    @Value("${app.mail.enabled:false}")
    private boolean enabled;

    @Value("${app.mail.host:}")
    private String host;

    @Value("${app.mail.port:587}")
    private int port;

    @Value("${app.mail.username:}")
    private String username;

    @Value("${app.mail.password:}")
    private String password;

    @Value("${app.mail.from:no-reply@mru.edu.in}")
    private String fromAddress;

    @Value("${app.mail.ssl:false}")
    private boolean useSsl;

    @Value("${app.mail.starttls:true}")
    private boolean useStartTls;

    @Value("${app.frontend.base-url:http://localhost:5173}")
    private String frontendBaseUrl;

    @Override
    public boolean deliverResetToken(User user, String rawToken, Instant expiresAt) {
        if (!enabled || host == null || host.isBlank()) {
            log.debug("Password recovery email delivery skipped because app.mail.enabled is false or host is unconfigured");
            return false;
        }
        String sanitizedBase = frontendBaseUrl.endsWith("/")
                ? frontendBaseUrl.substring(0, frontendBaseUrl.length() - 1)
                : frontendBaseUrl;
        String resetLink = sanitizedBase + "/reset-password?token="
                + URLEncoder.encode(rawToken, StandardCharsets.UTF_8);

        try {
            sendSmtpMessage(user.getEmail(), resetLink, expiresAt);
            log.info("Password recovery email dispatched for userId={}", user.getId());
            return true;
        } catch (IOException ex) {
            // Never log rawToken, resetLink, or SMTP credentials; return false so public endpoint leaks nothing.
            log.warn("SMTP recovery delivery failed for userId={}: {}", user.getId(), ex.getMessage());
            return false;
        }
    }

    private void sendSmtpMessage(String recipientEmail, String resetLink, Instant expiresAt) throws IOException {
        try (Socket rawSocket = openSocket()) {
            rawSocket.setSoTimeout(TIMEOUT_MS);
            BufferedReader reader = new BufferedReader(new InputStreamReader(rawSocket.getInputStream(), StandardCharsets.UTF_8));
            BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(rawSocket.getOutputStream(), StandardCharsets.UTF_8));

            expectCode(reader, 220);
            sendCommand(writer, "EHLO quantanova.local");
            String ehlo = readMultilineResponse(reader, 250);

            Socket activeSocket = rawSocket;
            if (!useSsl && useStartTls && ehlo.toUpperCase().contains("STARTTLS")) {
                sendCommand(writer, "STARTTLS");
                expectCode(reader, 220);
                SSLSocket tlsSocket = (SSLSocket) ((SSLSocketFactory) SSLSocketFactory.getDefault())
                        .createSocket(rawSocket, host.trim(), port, true);
                tlsSocket.setSoTimeout(TIMEOUT_MS);
                tlsSocket.startHandshake();
                activeSocket = tlsSocket;
                reader = new BufferedReader(new InputStreamReader(activeSocket.getInputStream(), StandardCharsets.UTF_8));
                writer = new BufferedWriter(new OutputStreamWriter(activeSocket.getOutputStream(), StandardCharsets.UTF_8));
                sendCommand(writer, "EHLO quantanova.local");
                readMultilineResponse(reader, 250);
            }

            if (username != null && !username.isBlank()) {
                sendCommand(writer, "AUTH LOGIN");
                expectCode(reader, 334);
                sendCommand(writer, Base64.getEncoder().encodeToString(username.getBytes(StandardCharsets.UTF_8)));
                expectCode(reader, 334);
                sendCommand(writer, Base64.getEncoder().encodeToString((password != null ? password : "").getBytes(StandardCharsets.UTF_8)));
                expectCode(reader, 235);
            }

            String cleanFrom = stripCrlf(fromAddress);
            String cleanTo = stripCrlf(recipientEmail);

            sendCommand(writer, "MAIL FROM:<" + cleanFrom + ">");
            expectCode(reader, 250);
            sendCommand(writer, "RCPT TO:<" + cleanTo + ">");
            expectCode(reader, 250);
            sendCommand(writer, "DATA");
            expectCode(reader, 354);

            String dateHeader = DateTimeFormatter.RFC_1123_DATE_TIME.format(Instant.now().atOffset(ZoneOffset.UTC));
            StringBuilder body = new StringBuilder();
            body.append("From: MRU-QuantaNova <").append(cleanFrom).append(">\r\n");
            body.append("To: <").append(cleanTo).append(">\r\n");
            body.append("Subject: MRU-QuantaNova Password Recovery Request\r\n");
            body.append("Date: ").append(dateHeader).append("\r\n");
            body.append("MIME-Version: 1.0\r\n");
            body.append("Content-Type: text/plain; charset=UTF-8\r\n\r\n");
            body.append("A password reset was requested for your MRU-QuantaNova account.\r\n\r\n");
            body.append("Use the following single-use recovery link before ")
                .append(expiresAt.toString()).append(" UTC:\r\n");
            body.append(resetLink).append("\r\n\r\n");
            body.append("If you did not request this change, ignore this message.\r\n.\r\n");

            writer.write(body.toString());
            writer.flush();
            expectCode(reader, 250);

            sendCommand(writer, "QUIT");
        }
    }

    private Socket openSocket() throws IOException {
        String trimmedHost = host.trim();
        if (useSsl) {
            SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
            SSLSocket socket = (SSLSocket) factory.createSocket();
            socket.connect(new InetSocketAddress(trimmedHost, port), TIMEOUT_MS);
            socket.startHandshake();
            return socket;
        }
        Socket socket = new Socket();
        socket.connect(new InetSocketAddress(trimmedHost, port), TIMEOUT_MS);
        return socket;
    }

    private static void sendCommand(BufferedWriter writer, String cmd) throws IOException {
        writer.write(cmd);
        writer.write("\r\n");
        writer.flush();
    }

    private static void expectCode(BufferedReader reader, int expected) throws IOException {
        readMultilineResponse(reader, expected);
    }

    private static String readMultilineResponse(BufferedReader reader, int expectedCode) throws IOException {
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            sb.append(line).append('\n');
            if (line.length() < 4 || line.charAt(3) == ' ') {
                int actual = line.length() >= 3 ? Integer.parseInt(line.substring(0, 3)) : -1;
                if (actual != expectedCode) {
                    throw new IOException("Unexpected SMTP response code " + actual);
                }
                return sb.toString();
            }
        }
        throw new IOException("Unexpected end of SMTP stream");
    }

    private static String stripCrlf(String value) {
        return value == null ? "" : value.replace("\r", "").replace("\n", "").trim();
    }
}

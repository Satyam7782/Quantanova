# Multi-stage build for MRU-QuantaNova Spring Boot 3.4 + Java 21 API on Render
FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build

COPY pom.xml .
# Use Google's Maven Central mirror in the builder stage to avoid shared-egress 429 limits from repo.maven.apache.org
RUN printf '%s\n' '<settings><mirrors><mirror><id>google-maven-central</id><mirrorOf>central</mirrorOf><url>https://maven-central.storage-download.googleapis.com/maven2</url></mirror></mirrors></settings>' > /tmp/maven-settings.xml \
    && mvn -B -q -s /tmp/maven-settings.xml -Dmaven.artifact.threads=2 dependency:go-offline dependency:resolve-plugins

COPY src ./src
RUN mvn -B -s /tmp/maven-settings.xml -Dmaven.artifact.threads=2 -DskipTests package \
    && rm -f /tmp/maven-settings.xml

FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

# Conservative JVM settings for Render Free 512 MB cgroups with AppCDS safe fallback
ENV JAVA_OPTS="-XX:MaxRAMPercentage=52.0 -Xss256k -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Djava.security.egd=file:/dev/./urandom -Xshare:auto"

COPY --from=builder /build/target/quantanova-backend-*.jar /tmp/app.jar

# Create non-root user, unpack version-independent JAR, and train deterministic AppCDS archive without DB access
RUN set -eux \
    && addgroup -S appgroup && adduser -S appuser -G appgroup \
    && mkdir -p /app/uploads /app/logs /var/data/uploads /app/exploded \
    && java -Djarmode=tools -jar /tmp/app.jar extract --destination /app/exploded --application-filename app.jar \
    && rm -f /tmp/app.jar \
    && cp_libs="$(find /app/exploded/lib -maxdepth 1 -type f -name '*.jar' | LC_ALL=C sort | tr '\n' ':' | sed 's/:$//')" \
    && printf '%s\n' '-cp' "/app/exploded/app.jar:${cp_libs}" > /app/classpath.args \
    && SPRING_PROFILES_ACTIVE=prod \
       FLYWAY_LOCATIONS=classpath:db/migration-tidb \
       DB_URL=jdbc:mysql://127.0.0.1:3306/build_placeholder \
       DB_USERNAME=build_user \
       DB_PASSWORD=build_password \
       JWT_SECRET=build-time-placeholder-secret-at-least-32-chars-not-used-at-runtime \
       CORS_ALLOWED_ORIGINS=https://example.invalid \
       FRONTEND_BASE_URL=https://example.invalid \
       STORAGE_TYPE=s3 \
       S3_ENDPOINT=https://s3.us-east-005.backblazeb2.com \
       S3_REGION=us-east-005 \
       S3_BUCKET=build-placeholder-bucket \
       S3_ACCESS_KEY=build-placeholder-key \
       S3_SECRET_KEY=build-placeholder-secret \
       UPLOADS_ENABLED=false \
       SPRINGDOC_ENABLED=false \
       ADMIN_BOOTSTRAP_ENABLED=false \
       LOG_FILE_PATH=/tmp/cds-build.log \
       java $JAVA_OPTS \
       -Dspring.context.exit=onRefresh \
       -XX:ArchiveClassesAtExit=/app/application.jsa \
       @/app/classpath.args \
       edu.mru.quantanova.QuantaNovaApplication \
       --spring.config.import= \
       --server.port=0 \
       --spring.flyway.enabled=false \
       --spring.jpa.hibernate.ddl-auto=none \
       --spring.datasource.hikari.initialization-fail-timeout=-1 \
       --spring.jpa.properties.hibernate.temp.use_jdbc_metadata_defaults=false \
       --spring.jpa.database-platform=org.hibernate.dialect.MySQLDialect \
    && rm -f /tmp/cds-build.log \
    && chown -R appuser:appgroup /app /var/data/uploads

USER appuser

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -XX:SharedArchiveFile=/app/application.jsa @/app/classpath.args edu.mru.quantanova.QuantaNovaApplication"]

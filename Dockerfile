# ---------- Stage 1: build the jar ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Copy pom.xml first and download dependencies on their own layer:
# Docker caches it, so later builds skip the download unless pom.xml changes
COPY pom.xml .
RUN mvn -q dependency:go-offline

COPY src ./src
# Tests need Testcontainers (Docker inside Docker), and CI already runs them
RUN mvn -q package -DskipTests

# ---------- Stage 2: run it ----------
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

# Heap up to 60% of container memory (default 25%); Serial GC has the smallest overhead
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC"

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
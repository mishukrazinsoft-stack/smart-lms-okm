require("dotenv").config();

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  jwtSecret: process.env.JWT_SECRET || "local-smart-lms-change-this-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  kafkaClientId: process.env.KAFKA_CLIENT_ID || "smart-lms-api",
  kafkaBrokers: (process.env.KAFKA_BROKERS || "localhost:9092").split(","),
  kafkaTopic: process.env.KAFKA_TOPIC || "lms.events",
  neo4jUri: process.env.NEO4J_URI || "bolt://localhost:7687",
  neo4jUser: process.env.NEO4J_USER || "neo4j",
  neo4jPassword: process.env.NEO4J_PASSWORD || "password123"
};

module.exports = env;

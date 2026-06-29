const app = require("./app");
const env = require("./config/env");
const prisma = require("./config/prisma");
const { initKafka, disconnectKafka } = require("./config/kafka");
const { verifyNeo4j, neo4jDriver } = require("./config/neo4j");

async function bootstrap() {
  await prisma.$connect();
  console.log("PostgreSQL connected through Prisma.");

  await initKafka();
  await verifyNeo4j();

  const server = app.listen(env.port, () => {
    console.log(`Smart LMS API running on port ${env.port}`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectKafka();
      await neo4jDriver.close();
      await prisma.$disconnect();
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

bootstrap().catch(async (error) => {
  console.error("Failed to start Smart LMS API:", error);
  await prisma.$disconnect();
  process.exit(1);
});

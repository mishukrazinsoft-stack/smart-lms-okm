const { Kafka, logLevel } = require("kafkajs");
const env = require("./env");

const kafka = new Kafka({
  clientId: env.kafkaClientId,
  brokers: env.kafkaBrokers,
  logLevel: logLevel.NOTHING,
  retry: {
    retries: 8,
    initialRetryTime: 300
  }
});

let producer = null;
let initialized = false;

async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function initKafka() {
  if (initialized) return;

  for (let attempt = 1; attempt <= 20; attempt += 1) {
    try {
      const admin = kafka.admin();
      await admin.connect();

      const topics = await admin.listTopics();
      if (!topics.includes(env.kafkaTopic)) {
        await admin.createTopics({
          topics: [{ topic: env.kafkaTopic, numPartitions: 1, replicationFactor: 1 }]
        });
      }

      await admin.disconnect();

      producer = kafka.producer({ allowAutoTopicCreation: true });
      await producer.connect();

      initialized = true;
      console.log(`Kafka connected. Topic: ${env.kafkaTopic}`);
      return;
    } catch (error) {
      console.log(`Kafka not ready. retry ${attempt}/20 - ${error.message}`);
      await delay(3000);
    }
  }

  throw new Error("Could not connect to Kafka after retries.");
}

async function publishEvent(event) {
  if (!initialized) {
    await initKafka();
  }

  const payload = {
    eventId: event.eventId || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    eventType: event.eventType,
    source: "smart-lms-api",
    occurredAt: new Date().toISOString(),
    ...event
  };

  await producer.send({
    topic: env.kafkaTopic,
    messages: [
      {
        key: payload.eventType || "lms.event",
        value: JSON.stringify(payload)
      }
    ]
  });

  return payload;
}

async function disconnectKafka() {
  if (producer) {
    await producer.disconnect();
  }
}

module.exports = {
  kafka,
  initKafka,
  publishEvent,
  disconnectKafka
};

#!/usr/bin/env python3
import json
import os
import time
from kafka import KafkaProducer

TOPIC_NAME = os.getenv("OKM_KAFKA_TOPIC", "lms.events")
KAFKA_BOOTSTRAP_SERVERS = os.getenv("OKM_KAFKA_BOOTSTRAP", "localhost:9092")

producer = KafkaProducer(
    bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
    value_serializer=lambda value: json.dumps(value).encode("utf-8"),
)

events = [
    {
        "eventType": "TEXT_ONLY_PAST",
        "source": "okm-test",
        "text": "The developer created a microservice yesterday.",
        "metadata": {"demo": True}
    },
    {
        "eventType": "TEXT_ONLY_PRESENT",
        "source": "okm-test",
        "text": "The manager signs the document right now.",
        "metadata": {"demo": True}
    },
    {
        "eventType": "TEXT_ONLY_FUTURE",
        "source": "okm-test",
        "text": "The team will launch the production software tomorrow.",
        "metadata": {"demo": True}
    }
]

for event in events:
    producer.send(TOPIC_NAME, event)
    print(f"Sent: {event['eventType']}")
    time.sleep(1)

producer.flush()
producer.close()

#!/usr/bin/env python3
"""
Smart LMS OKM Service

Consumes LMS events from Kafka, extracts structured and NLP-generated
Subject-Predicate-Object triples, stores them in Neo4j, and acts as the
intelligence layer for recommendations and learning behavior analysis.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from kafka import KafkaConsumer
from kafka.admin import KafkaAdminClient, NewTopic
from kafka.errors import KafkaError, NoBrokersAvailable, TopicAlreadyExistsError
from neo4j import GraphDatabase
from neo4j.exceptions import AuthError, ServiceUnavailable
import spacy


TOPIC_NAME = os.getenv("OKM_KAFKA_TOPIC", "lms.events")
KAFKA_BOOTSTRAP_SERVERS = os.getenv("OKM_KAFKA_BOOTSTRAP", "localhost:9092")
NEO4J_URI = os.getenv("OKM_NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("OKM_NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("OKM_NEO4J_PASSWORD", "password123")
SPACY_MODEL = os.getenv("OKM_SPACY_MODEL", "en_core_web_sm")


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def delay(seconds: int) -> None:
    time.sleep(seconds)


def load_spacy_model():
    try:
        return spacy.load(SPACY_MODEL)
    except OSError:
        print(f"spaCy model '{SPACY_MODEL}' not found. Downloading...")
        subprocess.check_call([sys.executable, "-m", "spacy", "download", SPACY_MODEL])
        return spacy.load(SPACY_MODEL)


def wait_for_neo4j(max_attempts: int = 40, delay_seconds: int = 5):
    last_error: Optional[Exception] = None

    for attempt in range(1, max_attempts + 1):
        try:
            driver = GraphDatabase.driver(
                NEO4J_URI,
                auth=(NEO4J_USER, NEO4J_PASSWORD),
                max_connection_lifetime=120,
            )
            with driver.session() as session:
                session.run("RETURN 1 AS ok").single()
            print("Connected to Neo4j.")
            return driver

        except AuthError as exc:
            print("Neo4j authentication failed.")
            raise exc

        except ServiceUnavailable as exc:
            last_error = exc
            print(f"Neo4j warming up... retry {attempt}/{max_attempts}")
            delay(delay_seconds)

        except Exception as exc:
            last_error = exc
            print(f"Neo4j connection error: {exc}. retry {attempt}/{max_attempts}")
            delay(delay_seconds)

    raise RuntimeError(f"Could not connect to Neo4j: {last_error}")


def wait_for_kafka(max_attempts: int = 40, delay_seconds: int = 5) -> None:
    last_error: Optional[Exception] = None

    for attempt in range(1, max_attempts + 1):
        try:
            admin = KafkaAdminClient(
                bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                client_id="smart-lms-okm-healthcheck",
                request_timeout_ms=10000,
            )
            admin.close()
            print("Connected to Kafka.")
            return

        except (NoBrokersAvailable, KafkaError, Exception) as exc:
            last_error = exc
            print(f"Kafka warming up... retry {attempt}/{max_attempts}")
            delay(delay_seconds)

    raise RuntimeError(f"Could not connect to Kafka: {last_error}")


def ensure_kafka_topic() -> None:
    admin = KafkaAdminClient(
        bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
        client_id="smart-lms-okm-topic-admin",
    )

    try:
        topics = set(admin.list_topics())
        if TOPIC_NAME in topics:
            print(f"Kafka topic already exists: {TOPIC_NAME}")
            return

        admin.create_topics([
            NewTopic(name=TOPIC_NAME, num_partitions=1, replication_factor=1)
        ])
        print(f"Kafka topic created: {TOPIC_NAME}")

    except TopicAlreadyExistsError:
        print(f"Kafka topic already exists: {TOPIC_NAME}")

    finally:
        admin.close()


def create_neo4j_constraints(driver) -> None:
    statements = [
        """
        CREATE CONSTRAINT entity_key_unique IF NOT EXISTS
        FOR (e:Entity)
        REQUIRE e.key IS UNIQUE
        """,
        """
        CREATE INDEX entity_type_index IF NOT EXISTS
        FOR (e:Entity)
        ON (e.type)
        """
    ]

    with driver.session() as session:
        for statement in statements:
            session.run(statement)

    print("Neo4j constraints and indexes checked.")


def normalize_key(value: str) -> str:
    return value.lower().strip().replace(" ", "_")


def subtree_text(token) -> str:
    words = [
        child.text
        for child in token.subtree
        if not child.is_space and child.dep_ not in {"det", "punct"}
    ]
    return " ".join(words).strip()


def detect_tense(token) -> str:
    aux_words = {child.lower_ for child in token.children if child.dep_ in {"aux", "auxpass"}}
    morph_tense = token.morph.get("Tense")

    if "will" in aux_words or "shall" in aux_words:
        return "Future"

    if morph_tense:
        return morph_tense[0]

    if token.tag_ in {"VBD", "VBN"}:
        return "Past"

    if token.tag_ in {"VBZ", "VBP", "VBG", "VB"}:
        return "Present/Unknown"

    return "Unknown"


def find_subject(token) -> Optional[str]:
    for child in token.children:
        if child.dep_ in {"nsubj", "nsubjpass", "csubj", "agent"}:
            return subtree_text(child)
    return None


def find_object(token) -> Optional[str]:
    for child in token.children:
        if child.dep_ in {"dobj", "obj", "attr", "oprd", "dative", "pobj", "xcomp", "ccomp"}:
            return subtree_text(child)

        if child.dep_ == "prep":
            for grandchild in child.children:
                if grandchild.dep_ == "pobj":
                    return subtree_text(grandchild)

    return None


def extract_nlp_triples(text: str, nlp) -> List[Dict[str, Any]]:
    doc = nlp(text)
    triples: List[Dict[str, Any]] = []

    for token in doc:
        if token.pos_ not in {"VERB", "AUX"}:
            continue

        subject = find_subject(token)
        obj = find_object(token)

        if not subject or not obj:
            continue

        triples.append({
            "subject": {
                "type": "NlpEntity",
                "key": f"nlp:{normalize_key(subject)}",
                "name": subject
            },
            "predicate": token.lemma_.lower(),
            "object": {
                "type": "NlpEntity",
                "key": f"nlp:{normalize_key(obj)}",
                "name": obj
            },
            "tense": detect_tense(token)
        })

    return triples


def normalize_structured_triple(raw: Dict[str, Any]) -> Dict[str, Any]:
    subject = raw.get("subject") or {}
    obj = raw.get("object") or {}

    subject_name = str(subject.get("name") or subject.get("key") or "Unknown Subject")
    object_name = str(obj.get("name") or obj.get("key") or "Unknown Object")

    return {
        "subject": {
            "type": subject.get("type") or "Entity",
            "key": subject.get("key") or f"{subject.get('type', 'entity').lower()}:{normalize_key(subject_name)}",
            "name": subject_name,
            "id": subject.get("id")
        },
        "predicate": str(raw.get("predicate") or "related_to").lower(),
        "object": {
            "type": obj.get("type") or "Entity",
            "key": obj.get("key") or f"{obj.get('type', 'entity').lower()}:{normalize_key(object_name)}",
            "name": object_name,
            "id": obj.get("id")
        },
        "tense": raw.get("tense") or "Unknown"
    }


def save_triple(tx, triple: Dict[str, Any], event: Dict[str, Any]) -> None:
    query = """
    MERGE (s:Entity {key: $subjectKey})
    ON CREATE SET s.created_at = $timestamp
    SET
      s.name = $subjectName,
      s.type = $subjectType,
      s.source_id = $subjectId,
      s.updated_at = $timestamp

    MERGE (o:Entity {key: $objectKey})
    ON CREATE SET o.created_at = $timestamp
    SET
      o.name = $objectName,
      o.type = $objectType,
      o.source_id = $objectId,
      o.updated_at = $timestamp

    CREATE (s)-[:ACTION {
      predicate: $predicate,
      tense: $tense,
      event_id: $eventId,
      event_type: $eventType,
      source: $source,
      source_text: $sourceText,
      metadata: $metadata,
      timestamp: $timestamp
    }]->(o)
    """

    metadata = event.get("metadata") or {}

    tx.run(
        query,
        subjectKey=triple["subject"]["key"],
        subjectName=triple["subject"]["name"],
        subjectType=triple["subject"]["type"],
        subjectId=triple["subject"].get("id"),
        objectKey=triple["object"]["key"],
        objectName=triple["object"]["name"],
        objectType=triple["object"]["type"],
        objectId=triple["object"].get("id"),
        predicate=triple["predicate"],
        tense=triple.get("tense", "Unknown"),
        eventId=event.get("eventId"),
        eventType=event.get("eventType"),
        source=event.get("source", "unknown"),
        sourceText=event.get("text", ""),
        metadata=json.dumps(metadata),
        timestamp=utc_now_iso(),
    )


def build_consumer() -> KafkaConsumer:
    return KafkaConsumer(
        TOPIC_NAME,
        bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
        value_deserializer=lambda message: json.loads(message.decode("utf-8")),
        key_deserializer=lambda message: message.decode("utf-8") if message else None,
        auto_offset_reset="earliest",
        enable_auto_commit=True,
        group_id="smart-lms-okm-service",
    )


def main() -> int:
    print("Starting Smart LMS OKM Service...")
    nlp = load_spacy_model()

    driver = wait_for_neo4j()
    wait_for_kafka()
    ensure_kafka_topic()
    create_neo4j_constraints(driver)

    print(f"OKM Service Online. Listening to topic: {TOPIC_NAME}")

    try:
        consumer = build_consumer()

        for message in consumer:
            event = message.value

            if not isinstance(event, dict):
                print("Skipping non-object Kafka event.")
                continue

            text = str(event.get("text", "")).strip()
            structured_triples = [
                normalize_structured_triple(item)
                for item in event.get("triples", [])
                if isinstance(item, dict)
            ]

            nlp_triples = extract_nlp_triples(text, nlp) if text else []
            all_triples = structured_triples + nlp_triples

            print(f"\nEvent: {event.get('eventType')} | text='{text}' | triples={len(all_triples)}")

            if not all_triples:
                print("  └─ No triples found.")
                continue

            with driver.session() as session:
                for triple in all_triples:
                    session.execute_write(save_triple, triple, event)
                    print(
                        "  └─► "
                        f"({triple['subject']['name']}) "
                        f"-[{triple['predicate']} | {triple.get('tense', 'Unknown')}]-> "
                        f"({triple['object']['name']})"
                    )

    except KeyboardInterrupt:
        print("Shutdown requested.")

    finally:
        try:
            consumer.close()
        except Exception:
            pass
        driver.close()
        print("OKM Service stopped.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

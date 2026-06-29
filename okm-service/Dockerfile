FROM python:3.11-slim

WORKDIR /usr/src/okm-service

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt \
    && python -m spacy download en_core_web_sm

COPY app.py ./
COPY test_stream.py ./

CMD ["python", "app.py"]

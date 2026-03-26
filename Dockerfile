FROM python:3.10-slim

RUN apt-get update && apt-get install -y iproute2 iputils-ping

RUN pip install scapy

WORKDIR /app

CMD ["tail", "-f", "/dev/null"]

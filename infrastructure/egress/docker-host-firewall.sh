#!/bin/sh
# Worker egress isolation for a single Docker host (SEC-006). NOT RUN OR VERIFIED in this repository.
# Run as root on the Docker host. It adds rules to DOCKER-USER for the worker's compose network only.
# Usage: docker-host-firewall.sh <worker-subnet-cidr>   (see: docker network inspect archmap_default)
set -eu
SUBNET="${1:?worker subnet CIDR required}"
for range in 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 169.254.0.0/16 100.64.0.0/10; do
  # Keep traffic inside the compose subnet (postgres, redis, s3, api); drop other private ranges.
  iptables -C DOCKER-USER -s "$SUBNET" -d "$range" -j DROP 2>/dev/null ||
    iptables -I DOCKER-USER -s "$SUBNET" -d "$range" -j DROP
done
iptables -C DOCKER-USER -s "$SUBNET" -d "$SUBNET" -j ACCEPT 2>/dev/null ||
  iptables -I DOCKER-USER -s "$SUBNET" -d "$SUBNET" -j ACCEPT
echo "worker egress rules installed for $SUBNET"

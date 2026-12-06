# Worker egress isolation (SEC-006)

Status: **artifacts delivered, enforcement unverified.** Nothing here was applied to a real network. The register row stays Blocked until the owner applies one of these on real infrastructure and `verify-egress.sh` passes inside the worker.

| File                      | Where it applies                                                                       |
| ------------------------- | -------------------------------------------------------------------------------------- |
| `k8s-networkpolicy.yaml`  | Kubernetes with a NetworkPolicy-enforcing CNI. Allows DNS, the data stores, HTTPS out. |
| `docker-host-firewall.sh` | One Docker host (iptables `DOCKER-USER`). Drops private ranges and metadata.           |
| `verify-egress.sh`        | Inside the worker. Checks that metadata, private and loopback targets are blocked.     |

On a cloud provider, express the same intent as a security group or firewall rule on the worker's network interface: allow TCP 443 to the internet and the data stores; deny `169.254.169.254` and private ranges. The application already refuses to execute repository code and extracts archives with path and link checks; egress isolation is the second layer if that ever fails.

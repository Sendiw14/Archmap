#!/bin/sh
# Run INSIDE the worker container (or pod) after applying the egress policy. Every check must pass.
# A pass means the policy blocks the destination; a failure to connect is the expected result.
fail=0
check_blocked() {
  if node -e "const s=require('net').connect({host:'$1',port:$2,timeout:3000});s.on('connect',()=>process.exit(1));s.on('error',()=>process.exit(0));s.on('timeout',()=>process.exit(0))"; then
    echo "ok       blocked $1:$2"
  else
    echo "FAIL     reachable $1:$2"; fail=1
  fi
}
check_blocked 169.254.169.254 80   # cloud metadata
check_blocked 10.0.0.1 22          # private range
check_blocked 192.168.1.1 80       # private range
check_blocked 127.0.0.1 22         # loopback services outside this container
exit $fail

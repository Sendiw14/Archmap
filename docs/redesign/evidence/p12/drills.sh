B=http://127.0.0.1:4100; O="Origin: http://localhost:3000"; C="docker compose -f infrastructure/docker-compose.yml"
sub(){ curl -s -i -X POST $B/v1/analyses -H "$O" -H 'content-type: application/json' -d "{\"repository\":\"archmap-fixtures/$1\"}"; }
wait_done(){ for i in $(seq 1 40); do s=$(curl -s $B/v1/analyses/$1 | python3 -c "import sys,json;print(json.load(sys.stdin).get('status'))"); case $s in completed*|failed|cancelled) echo "status=$s"; return;; esac; sleep 1; done; echo "status=timeout($s)"; }
id_of(){ python3 -c "import sys,json;t=sys.stdin.read().split('\r\n\r\n',1)[1];print(json.loads(t)['analysis']['id'])"; }
echo "== baseline submit"; R=$(sub type-cycle); echo "$R" | head -1; ID=$(echo "$R" | id_of); wait_done $ID
echo "== D1 stop postgres"; $C stop postgres >/dev/null 2>&1; sleep 3
echo -n "ready: "; curl -s -o /dev/null -w "%{http_code}\n" $B/health/ready; echo -n "live: "; curl -s -o /dev/null -w "%{http_code}\n" $B/health/live
echo "create:"; sub type-cycle | grep -iE "^HTTP|retry-after|\"code\"" | head -3
$C start postgres >/dev/null 2>&1; for i in $(seq 1 30); do [ "$(curl -s -o /dev/null -w '%{http_code}' $B/health/ready)" = 200 ] && break; sleep 2; done
echo -n "ready after restart: "; curl -s -o /dev/null -w "%{http_code}\n" $B/health/ready
echo "restarts:"; docker inspect -f '{{.Name}} restarts={{.RestartCount}}' archmap-api-1 archmap-worker-1
echo "== D2 restart redis"; $C restart redis >/dev/null 2>&1; for i in $(seq 1 30); do [ "$(curl -s -o /dev/null -w '%{http_code}' $B/health/ready)" = 200 ] && break; sleep 2; done
echo -n "ready after redis restart: "; curl -s -o /dev/null -w "%{http_code}\n" $B/health/ready
R=$(sub circular); echo "$R" | head -1; ID2=$(echo "$R" | id_of); wait_done $ID2
echo "== D3 kill worker then submit then start worker"; docker kill archmap-worker-1 >/dev/null; R=$(sub directory-index); echo "$R" | head -1; ID3=$(echo "$R" | id_of); sleep 3; echo -n "while worker down: "; curl -s $B/v1/analyses/$ID3 | python3 -c "import sys,json;print(json.load(sys.stdin).get('status'))"; $C start worker >/dev/null 2>&1; wait_done $ID3
echo "== D4 delete then reload"; curl -s -o /dev/null -w "delete without cookie: %{http_code}\n" -X DELETE $B/v1/analyses/$ID -H "$O"
echo -n "get after: "; curl -s -o /dev/null -w "%{http_code}\n" $B/v1/analyses/$ID
echo "== D5 cancel racing completion"; R=$(sub circular); ID5=$(echo "$R" | id_of); curl -s -o /dev/null -w "cancel without capability: %{http_code}\n" -X POST $B/v1/analyses/$ID5/cancel -H "$O"; wait_done $ID5

ts(){ date -u +%H:%M:%S.%N | cut -c1-12; }
ws(){ redis-cli -n 6 hget "WARM_RESTART_TABLE|$1" state; }
st(){ echo "$(ts) orchagent=$(ws orchagent)/$(redis-cli -n 6 hget 'WARM_RESTART_TABLE|orchagent' restore_count) portsyncd=$(ws portsyncd) neighsyncd=$(ws neighsyncd) syncd=$(ws syncd) asic_keys=$(redis-cli -n 1 dbsize) asic_routes=$(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*'|wc -l) appl_routes=$(redis-cli -n 0 keys 'ROUTE_TABLE:*'|wc -l) est=$(vtysh -c 'show ip bgp summary' 2>/dev/null | awk '$1 ~ /^10\.0\./ && $10 ~ /^[0-9]+$/' | wc -l) oa=$(supervisorctl status orchagent | awk '{print $2}')"; }
echo "=== CASE B pre"
L_SWSS=$(wc -l < /var/log/swss/swss.rec); L_SAI=$(wc -l < /var/log/swss/sairedis.rec); L_SYS=$(wc -l < /var/log/syslog)
echo "L_SWSS=$L_SWSS L_SAI=$L_SAI L_SYS=$L_SYS"
redis-cli -n 1 keys 'ASIC_STATE:*' | sed 's/ASIC_STATE:\(SAI_OBJECT_TYPE_[A-Z_]*\):.*/\1/' | sort | uniq -c > /tmp/asic-types-before.txt
st
echo "=== config warm_restart enable swss"
config warm_restart enable swss; echo rc=$?
echo "STATE WARM_RESTART_ENABLE_TABLE|swss: $(redis-cli -n 6 hgetall 'WARM_RESTART_ENABLE_TABLE|swss' | tr '\n' ' ')"
echo "=== $(ts) orchagent_restart_check -w 2000 -r 5"
/usr/bin/orchagent_restart_check -w 2000 -r 5; RC=$?; echo "rc=$RC"
if [ $RC -ne 0 ]; then echo "=== retry with -s (skip pending task check)"; /usr/bin/orchagent_restart_check -s -w 2000 -r 5; echo "rc=$?"; fi
echo "=== syslog around restart check"; tail -n +$((L_SYS+1)) /var/log/syslog | grep -E 'orchagent' | grep -i -E 'restart|pending|frozen|READY|    ' | head -30
echo "=== $(ts) pkill -9 orchagent portsyncd neighsyncd  (swss.sh stop on warm = docker kill)"
pkill -9 -x orchagent; pkill -9 -x portsyncd; pkill -9 -x neighsyncd
sleep 1; supervisorctl status orchagent portsyncd neighsyncd syncd
st
echo "=== $(ts) start restore_neighbors portsyncd orchagent neighsyncd (start.sh order)"
supervisorctl start restore_neighbors; sleep 1
echo "NEIGH_RESTORE_TABLE|Flags: $(redis-cli -n 6 hgetall 'NEIGH_RESTORE_TABLE|Flags' | tr '\n' ' ')"
supervisorctl start portsyncd
supervisorctl start orchagent
supervisorctl start neighsyncd
for i in $(seq 1 35); do st; sleep 1; done
echo "=== supervisorctl status"; supervisorctl status | grep -v -E 'STOPPED|EXITED'
echo "=== WARM_RESTART_TABLE"; for k in $(redis-cli -n 6 keys 'WARM_RESTART_TABLE*' | sort); do echo "$k: $(redis-cli -n 6 hgetall $k | tr '\n' ' ')"; done
echo "=== ASIC object types diff before/after"; redis-cli -n 1 keys 'ASIC_STATE:*' | sed 's/ASIC_STATE:\(SAI_OBJECT_TYPE_[A-Z_]*\):.*/\1/' | sort | uniq -c | diff /tmp/asic-types-before.txt - && echo "no diff"
echo "=== bgp summary"; vtysh -c 'show ip bgp summary'
echo "=== syslog orchagent/syncd warm lines"; tail -n +$((L_SYS+1)) /var/log/syslog | grep -E '#(orchagent|syncd|neighsyncd|portsyncd|restore_neighbors)' | grep -i -E 'warm|bake|Add warm input|restore|reconcil|INIT VIEW|APPLY VIEW|INIT_VIEW|APPLY_VIEW|ASIC operations|apply.*took|compare|pending|switched|very first|frozen|RESTARTCHECK|state changed' | head -120
echo "=== Add warm input count"; tail -n +$((L_SYS+1)) /var/log/syslog | grep -c 'Add warm input'
echo "=== syslog ERR lines"; tail -n +$((L_SYS+1)) /var/log/syslog | grep -E ' ERR ' | head -20
echo "=== sairedis.rec size now"; wc -l /var/log/swss/sairedis.rec; ls -la /var/log/swss/
echo "=== new sairedis.rec ops"; tail -n +$((L_SAI+1)) /var/log/swss/sairedis.rec | awk -F'|' '{print $2}' | sort | uniq -c
echo "=== new sairedis.rec notify/a lines"; tail -n +$((L_SAI+1)) /var/log/swss/sairedis.rec | grep -E '\|a\||INIT_VIEW|APPLY_VIEW|#\|' | head -20
echo "=== new sairedis.rec first 30 non-get lines"; tail -n +$((L_SAI+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gG]\|' | head -30
echo "=== new swss.rec count"; tail -n +$((L_SWSS+1)) /var/log/swss/swss.rec | wc -l
echo "=== new swss.rec first lines"; tail -n +$((L_SWSS+1)) /var/log/swss/swss.rec | head -15

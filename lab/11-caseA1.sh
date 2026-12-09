CASE=A1
cat > /tmp/frr-apply.sh <<'EOF'
vtysh -c 'configure terminal' \
      -c 'router bgp 65104' \
      -c 'bgp router-id 10.255.2.4' \
      -c 'no bgp ebgp-requires-policy' \
      -c 'neighbor 10.0.1.6 remote-as 65100' \
      -c 'neighbor 10.0.2.6 remote-as 65100' \
      -c 'neighbor 10.0.3.6 remote-as 65100' \
      -c 'neighbor 10.0.4.6 remote-as 65100' \
      -c 'neighbor 10.0.1.6 timers connect 5' \
      -c 'neighbor 10.0.1.6 timers 1 3' \
      -c 'neighbor 10.0.2.6 timers connect 5' \
      -c 'neighbor 10.0.2.6 timers 1 3' \
      -c 'neighbor 10.0.3.6 timers connect 5' \
      -c 'neighbor 10.0.3.6 timers 1 3' \
      -c 'neighbor 10.0.4.6 timers connect 5' \
      -c 'neighbor 10.0.4.6 timers 1 3' \
      -c 'address-family ipv4 unicast' \
      -c 'network 10.255.2.4/32' \
      -c 'network 192.168.4.0/24' \
      -c 'maximum-paths 8' \
      -c 'exit-address-family'
EOF
ts(){ date -u +%H:%M:%S.%N | cut -c1-12; }
st(){ echo "$(ts) bgp_state=$(redis-cli -n 6 hget 'WARM_RESTART_TABLE|bgp' state) restore_count=$(redis-cli -n 6 hget 'WARM_RESTART_TABLE|bgp' restore_count) appl_routes=$(redis-cli -n 0 keys 'ROUTE_TABLE:*'|wc -l) asic_routes=$(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*'|wc -l) kern_bgp=$(ip route | grep -c 'proto bgp') est=$(vtysh -c 'show ip bgp summary' 2>/dev/null | awk '$1 ~ /^10\.0\./ && $10 ~ /^[0-9]+$/' | wc -l)"; }
echo "=== CASE ${CASE} pre"
vtysh -c 'show running-config' > /tmp/frr-before-${CASE}.txt
L_SWSS=$(wc -l < /var/log/swss/swss.rec); L_SAI=$(wc -l < /var/log/swss/sairedis.rec); L_SYS=$(wc -l < /var/log/syslog)
echo "L_SWSS=$L_SWSS L_SAI=$L_SAI L_SYS=$L_SYS"
st
echo "=== enable warm_restart bgp + bgp_timer 30"
config warm_restart enable bgp; echo rc=$?
config warm_restart bgp_timer 30; echo rc=$?
echo "STATE WARM_RESTART_ENABLE_TABLE|bgp: $(redis-cli -n 6 hgetall 'WARM_RESTART_ENABLE_TABLE|bgp' | tr '\n' ' ')"
echo "CONFIG WARM_RESTART|bgp: $(redis-cli -n 4 hgetall 'WARM_RESTART|bgp' | tr '\n' ' ')"
echo "=== $(ts) pkill -9 zebra; pkill -9 bgpd   (same as bgp.sh stop on warm)"
pkill -9 zebra; pkill -9 bgpd
for i in 1 2 3; do sleep 1; st; done
echo "=== $(ts) supervisorctl start zebra"; supervisorctl start zebra
sleep 2
echo "=== $(ts) supervisorctl start bgpd"; supervisorctl start bgpd
sleep 1
bash /tmp/frr-apply.sh
echo "=== $(ts) bgp config re-applied"
for i in $(seq 1 40); do st; sleep 1; done
echo "=== supervisorctl status (frr/fpmsyncd)"; supervisorctl status zebra bgpd staticd mgmtd fpmsyncd
echo "=== running-config diff vs before"; vtysh -c 'show running-config' | diff /tmp/frr-before-${CASE}.txt - && echo "no diff"
echo "=== bgp summary"; vtysh -c 'show ip bgp summary'
echo "=== GR info 10.0.1.6"; vtysh -c 'show bgp neighbors 10.0.1.6 graceful-restart' | sed -n '8,30p'
echo "=== new swss.rec lines"; tail -n +$((L_SWSS+1)) /var/log/swss/swss.rec | head -80
echo "=== new swss.rec count"; tail -n +$((L_SWSS+1)) /var/log/swss/swss.rec | wc -l
echo "=== new sairedis.rec (filtered, no get/query/notify-counters)"; tail -n +$((L_SAI+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQ]\|' | head -80
echo "=== new sairedis.rec count by op"; tail -n +$((L_SAI+1)) /var/log/swss/sairedis.rec | awk -F'|' '{print $2}' | sort | uniq -c
echo "=== syslog warm lines"; tail -n +$((L_SYS+1)) /var/log/syslog | grep -i -E 'warm|reconcil|restor|eoiu|fpmsyncd|Connection lost|Connected' | grep -v -i 'vtysh' | head -80

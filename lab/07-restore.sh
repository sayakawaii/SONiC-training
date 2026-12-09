P=172.16.73.0/24
S0=$(wc -l < /var/log/swss/swss.rec); A0=$(wc -l < /var/log/swss/sairedis.rec); L0=$(wc -l < /var/log/syslog)
echo "=== RESTORE"
date +%T.%N
vtysh -c 'conf t' -c 'router bgp 65103' -c 'address-family ipv4 unicast' -c "no network $P"
sleep 2
date +%T.%N
vtysh -c 'conf t' -c "no ip route $P blackhole"
sleep 2
swssloglevel -l NOTICE -c fpmsyncd
sleep 1
echo "=== VERIFY"
echo -n "fpmsyncd loglevel: "; redis-cli -n 4 hget 'LOGGER|fpmsyncd' LOGLEVEL
vtysh -c 'show running-config' > /tmp/rc_after.txt
echo "--- running-config diff (expect empty)"; diff /tmp/rc_before.txt /tmp/rc_after.txt && echo "IDENTICAL"
redis-cli -n 0 keys 'ROUTE_TABLE:*' | sort > /tmp/rt_after.txt
echo "--- ROUTE_TABLE keys diff (expect empty)"; diff /tmp/rt_before.txt /tmp/rt_after.txt && echo "IDENTICAL ($(wc -l < /tmp/rt_after.txt) keys)"
echo "--- ASIC_DB 172.16.73 (expect none)"; redis-cli -n 1 --scan --pattern "ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*172.16.73.0*"
echo "--- kernel (expect none)"; ip route show $P
vtysh -c 'show ip bgp summary' | grep -E "^10\."
echo "=== NEW swss.rec"
tail -n +$((S0+1)) /var/log/swss/swss.rec
echo "=== NEW sairedis.rec"
tail -n +$((A0+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQp]\|' | grep -v "COUNTER\|STATS" | head
echo "=== NEW syslog fpmsyncd"
tail -n +$((L0+1)) /var/log/syslog | grep -E "fpmsyncd" | head

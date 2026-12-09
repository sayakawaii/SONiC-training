P=172.16.73.0/24
echo "=== ORIGINAL STATE"
date +%T.%N
vtysh -c 'show running-config' > /tmp/rc_before.txt
grep -E "network|ip route" /tmp/rc_before.txt
redis-cli -n 0 keys 'ROUTE_TABLE:*' | sort > /tmp/rt_before.txt; wc -l < /tmp/rt_before.txt
echo -n "fpmsyncd loglevel: "; redis-cli -n 4 hget 'LOGGER|fpmsyncd' LOGLEVEL
vtysh -c 'show ip bgp summary' | grep -E "^10\."
S0=$(wc -l < /var/log/swss/swss.rec); A0=$(wc -l < /var/log/swss/sairedis.rec); L0=$(wc -l < /var/log/syslog)

echo "=== STEP 1: fpmsyncd loglevel -> INFO"
swssloglevel -l INFO -c fpmsyncd
sleep 2
echo "=== STEP 2: static blackhole route"
date +%T.%N
vtysh -c 'conf t' -c "ip route $P blackhole"
sleep 2
vtysh -c "show ip route $P"
vtysh -c "show ip route $P json" | grep -E '"(protocol|selected|installed|offloaded|blackhole|uptime)"'
echo "--- APPL_DB"
redis-cli -n 0 hgetall "ROUTE_TABLE:$P" | paste - -
echo "--- APPL_STATE_DB"
redis-cli -n 14 hgetall "ROUTE_TABLE:$P" | paste - -
echo "--- kernel"
ip route show $P
echo "--- ASIC_DB"
K=$(redis-cli -n 1 --scan --pattern "ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*172.16.73.0*")
echo "$K"; redis-cli -n 1 hgetall "$K" | paste - -

echo "=== STEP 3: BGP network statement"
date +%T.%N
vtysh -c 'conf t' -c 'router bgp 65103' -c 'address-family ipv4 unicast' -c "network $P"
sleep 3
vtysh -c "show ip bgp $P"

echo "=== NEW swss.rec"
tail -n +$((S0+1)) /var/log/swss/swss.rec
echo "=== NEW sairedis.rec (non-get)"
tail -n +$((A0+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQp]\|' | grep -v "COUNTER\|STATS" | head -30
echo "=== NEW syslog (fpmsyncd / zebra / bgpd)"
tail -n +$((L0+1)) /var/log/syslog | grep -E "fpmsyncd|zebra|bgpd|staticd" | head -40

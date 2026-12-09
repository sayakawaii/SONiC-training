P=172.16.83.0/24
A0=$(wc -l < /var/log/swss/sairedis.rec); L0=$(wc -l < /var/log/syslog)
echo "=== RESTORE"
date +%T.%N
vtysh -c 'conf t' -c "no ip route $P 10.0.1.4" -c "no ip route $P 10.0.2.4"
sleep 3
echo "=== NEW sairedis.rec"
tail -n +$((A0+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQp]\|' | cut -c1-260
echo "=== NEW syslog syncd (INFO)"
tail -n +$((L0+1)) /var/log/syslog | grep "#syncd" | grep -E "processSingleEvent|processBulk|processOid|erase|remove" | head -20 | cut -c1-230
swssloglevel -l NOTICE -c syncd
sleep 1
echo "=== VERIFY"
echo -n "syncd loglevel: "; redis-cli -n 4 hget 'LOGGER|syncd' LOGLEVEL
vtysh -c 'show running-config' > /tmp/rc8_after.txt
diff /tmp/rc8_before.txt /tmp/rc8_after.txt && echo "running-config IDENTICAL"
echo -n "VIDTORID: "; redis-cli -n 1 hlen VIDTORID
echo -n "RIDTOVID: "; redis-cli -n 1 hlen RIDTOVID
echo -n "VIDCOUNTER: "; redis-cli -n 1 get VIDCOUNTER
echo -n "ASIC NHG count: "; redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_NEXT_HOP_GROUP:*' | wc -l
echo -n "ROUTE_TABLE keys: "; redis-cli -n 0 keys 'ROUTE_TABLE:*' | wc -l
echo -n "ASIC ROUTE_ENTRY: "; redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*' | wc -l
vtysh -c 'show ip bgp summary' | grep -E "^10\."

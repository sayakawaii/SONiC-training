P=172.16.83.0/24
echo "=== ORIGINAL"
vtysh -c 'show running-config' > /tmp/rc8_before.txt; grep -E "ip route" /tmp/rc8_before.txt; echo "(no ip route lines above = none)"
echo -n "syncd loglevel: "; redis-cli -n 4 hget 'LOGGER|syncd' LOGLEVEL
echo -n "VIDTORID: "; redis-cli -n 1 hlen VIDTORID
echo -n "VIDCOUNTER: "; redis-cli -n 1 get VIDCOUNTER
echo -n "ASIC NHG count: "; redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_NEXT_HOP_GROUP:*' | wc -l
A0=$(wc -l < /var/log/swss/sairedis.rec); L0=$(wc -l < /var/log/syslog)
echo "=== syncd loglevel -> INFO"
swssloglevel -l INFO -c syncd
sleep 2
echo "=== add 2-path static route"
date +%T.%N
vtysh -c 'conf t' -c "ip route $P 10.0.1.4" -c "ip route $P 10.0.2.4"
sleep 3
vtysh -c "show ip route $P"
redis-cli -n 0 hgetall "ROUTE_TABLE:$P" | paste - -
echo -n "VIDTORID: "; redis-cli -n 1 hlen VIDTORID
echo -n "VIDCOUNTER: "; redis-cli -n 1 get VIDCOUNTER
for k in $(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_NEXT_HOP_GROUP:*'); do V=${k##*NEXT_HOP_GROUP:}; echo "$k  VID->RID $(redis-cli -n 1 hget VIDTORID $V)"; done
echo "=== NEW sairedis.rec"
tail -n +$((A0+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQp]\|' | cut -c1-300
echo "=== NEW syslog syncd (INFO)"
tail -n +$((L0+1)) /var/log/syslog | grep "#syncd" | grep -vE "FlexCounter|flex|Counter|counter" | head -40 | cut -c1-260

P=172.16.73.0/24
date +%T.%N
vtysh -c "show ip route $P"
vtysh -c "show ip bgp $P" | head -30
redis-cli -n 0 hgetall "ROUTE_TABLE:$P" | paste - -
grep "172.16.73" /var/log/swss/swss.rec | tail -5
grep "172.16.73" /var/log/swss/sairedis.rec | tail -5

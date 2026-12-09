echo "### $(hostname) $(date -u +%T) read-only probe"
echo "== CONFIG SRV6 keys"; redis-cli -n 4 keys 'SRV6*'
echo "== APPL SRV6 keys"; redis-cli -n 0 keys 'SRV6*'
echo "== ASIC SRV6/MY_SID"; redis-cli -n 1 keys '*MY_SID*' ; redis-cli -n 1 keys '*SRV6*'
echo "== bgpcfgd srv6 manager"; find / -name 'managers_srv6*.py' 2>/dev/null | head; ps aux | grep -E "bgpcfgd|frrcfgd|staticd|zebra|fpmsyncd" | grep -v grep | awk '{print $11,$12,$13}'
echo "== docker_routing_config_mode: [$(redis-cli -n 4 hget 'DEVICE_METADATA|localhost' docker_routing_config_mode)]"
echo "== frr version"; vtysh -c 'show version' | head -2
echo "== frr srv6"; vtysh -c 'show segment-routing srv6 locator' 2>&1 | head; vtysh -c 'show running-config' | grep -n -A6 segment-routing
echo "== kernel seg6"; sysctl net.ipv6.conf.all.seg6_enabled 2>&1; ip -6 route show table all | grep -i seg6 | head
echo "== ipv6 forwarding"; sysctl net.ipv6.conf.all.forwarding
echo "== ROUTE count $(redis-cli -n 0 keys 'ROUTE_TABLE:*' | wc -l)  ASIC route $(redis-cli -n 1 keys '*ROUTE_ENTRY*' | wc -l)"
echo "== bgp summary"; vtysh -c 'show ip bgp summary' | grep -E "^10\.|Neighbor"
echo "== DASH"; redis-cli -n 0 keys 'DASH*' | head -3; ls /usr/bin | grep -i dash; grep -c dash /usr/bin/orchagent 2>/dev/null

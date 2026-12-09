echo "=== date"; date
echo "=== ps (route path processes)"
ps -eo pid,args | grep -E "zebra|bgpd|fpmsyncd|orchagent|syncd|staticd|bgpcfgd" | grep -v grep
echo "=== ss 2620"
ss -tnp 2>/dev/null | grep -E "2620" || netstat -tnp 2>/dev/null | grep 2620
echo "=== ss listen"
ss -tlnp 2>/dev/null | grep -E "2620|8100|5555|2601|2605"
echo "=== vtysh show running-config"
vtysh -c 'show running-config'
echo "=== show ip route"
vtysh -c 'show ip route'
echo "=== show ip route json (first prefixes)"
vtysh -c 'show ip route 192.168.1.0/24 json'
vtysh -c 'show ip route 10.255.1.1/32 json' 2>/dev/null | head -60
echo "=== show zebra dplane providers"
vtysh -c 'show zebra dplane providers'
vtysh -c 'show zebra dplane detailed' 2>&1 | head -40
echo "=== show fpm"
vtysh -c 'show fpm counters' 2>&1 | head -30
vtysh -c 'show fpm status' 2>&1 | head -30
echo "=== show bgp summary"
vtysh -c 'show ip bgp summary'
echo "=== DEVICE_METADATA"
redis-cli -n 4 hgetall 'DEVICE_METADATA|localhost'
echo "=== SYSTEM_DEFAULTS"
redis-cli -n 4 keys 'SYSTEM_DEFAULTS*'
redis-cli -n 4 hgetall 'SYSTEM_DEFAULTS|swss_zmq'
echo "=== ROUTE_TABLE count / keys"
redis-cli -n 0 keys 'ROUTE_TABLE:*' | sort
echo "=== NEXTHOP_GROUP_TABLE / LABEL_ROUTE"
redis-cli -n 0 keys 'NEXTHOP_GROUP_TABLE*' | head
redis-cli -n 0 keys 'LABEL_ROUTE_TABLE*' | head
echo "=== APPL_STATE_DB (14) ROUTE_TABLE"
redis-cli -n 14 keys 'ROUTE_TABLE*' | head
echo "=== sample ROUTE_TABLE entries"
for k in $(redis-cli -n 0 keys 'ROUTE_TABLE:*' | sort | head -20); do echo "--- $k"; redis-cli -n 0 hgetall "$k" | paste - - ; done
echo "=== kernel routes"
ip route show
ip -d route show | head -5
echo "=== loglevel"
redis-cli -n 4 keys 'LOGGER*'
redis-cli -n 4 hgetall 'LOGGER|fpmsyncd'
echo "=== zebra / fpm in syslog"
grep -iE "fpm|dplane" /var/log/syslog | tail -20
echo "=== supervisord bgp conf"
ls /etc/supervisor/conf.d/ 2>/dev/null
grep -A3 -E "program:zebra|program:fpmsyncd|program:bgpd" /etc/supervisor/conf.d/*.conf 2>/dev/null
echo "=== frr daemons"
cat /etc/frr/daemons 2>/dev/null | grep -vE "^#|^$"
echo "=== swss.rec size"
wc -l /var/log/swss/swss.rec /var/log/swss/sairedis.rec

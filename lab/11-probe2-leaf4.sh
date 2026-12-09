echo "=== supervisord autorestart"; grep -n -E '^\[program|autorestart|autostart|startsecs|dependent' /etc/supervisor/conf.d/supervisord.conf | grep -A3 -E 'orchagent|zebra|bgpd|fpmsyncd|neighsyncd|portsyncd|syncd\]|staticd|restore_neighbors|arp_update' | head -60
echo "=== orchagent.sh"; cat /usr/bin/orchagent.sh
echo "=== start.sh warm refs"; grep -n -i -E 'warm|restore|flush|fast' /usr/bin/start.sh
echo "=== syncd_start.sh / init_common warm refs"; grep -n -i -E 'warm|fast|BOOT_TYPE|-t ' /usr/bin/syncd_start.sh /usr/bin/syncd_init_common.sh | head -40
echo "=== sai.profile"; cat /usr/share/sonic/hwsku/sai.profile
echo "=== NEIGH_RESTORE_TABLE"; redis-cli -n 6 keys 'NEIGH_RESTORE*'; redis-cli -n 6 hgetall 'NEIGH_RESTORE_TABLE|Flags'
echo "=== FRR GR per neighbor"; vtysh -c 'show bgp neighbors 10.0.1.6 graceful-restart'
echo "=== FRR running bgp section"; vtysh -c 'show running-config' | sed -n '/router bgp/,/^exit/p'
echo "=== FRR version"; vtysh -c 'show version' | head -3
echo "=== bgp ipv6 summary"; vtysh -c 'show bgp ipv6 summary' 2>&1 | head -12
echo "=== APPL ROUTE_TABLE keys"; redis-cli -n 0 keys 'ROUTE_TABLE:*' | sort
echo "=== sample route"; redis-cli -n 0 hgetall 'ROUTE_TABLE:192.168.1.0/24'
echo "=== ip route proto bgp"; ip route | grep -c 'proto bgp'; ip route | head -30
echo "=== orchagent_restart_check help"; /usr/bin/orchagent_restart_check -h 2>&1 | head -20
echo "=== syslog size"; wc -l /var/log/syslog
echo "=== loglevels"; for k in $(redis-cli -n 4 keys 'LOGGER|*'); do echo "$k $(redis-cli -n 4 hget $k LOGLEVEL)"; done
echo "=== STATE keys types"; redis-cli -n 6 keys '*' | sed 's/|.*//' | sort | uniq -c

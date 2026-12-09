echo "=== date"; date -u
echo "=== hostname"; hostname
echo "=== supervisorctl status"; supervisorctl status
echo "=== bgp summary"; vtysh -c 'show ip bgp summary'
echo "=== route count FRR"; vtysh -c 'show ip route summary'
echo "=== APPL ROUTE_TABLE count"; redis-cli -n 0 keys 'ROUTE_TABLE:*' | wc -l
echo "=== ASIC ROUTE_ENTRY count"; redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*' | wc -l
echo "=== ASIC NHG count"; redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_NEXT_HOP_GROUP:*' | wc -l
echo "=== ASIC total keys"; redis-cli -n 1 dbsize
echo "=== STATE WARM_RESTART_ENABLE_TABLE"; for k in $(redis-cli -n 6 keys 'WARM_RESTART_ENABLE_TABLE*'); do echo "$k: $(redis-cli -n 6 hgetall $k | tr '\n' ' ')"; done
echo "=== STATE WARM_RESTART_TABLE"; for k in $(redis-cli -n 6 keys 'WARM_RESTART_TABLE*' | sort); do echo "$k: $(redis-cli -n 6 hgetall $k | tr '\n' ' ')"; done
echo "=== CONFIG WARM_RESTART"; for k in $(redis-cli -n 4 keys 'WARM_RESTART*'); do echo "$k: $(redis-cli -n 4 hgetall $k | tr '\n' ' ')"; done
echo "=== STATE BGP_STATE_TABLE"; redis-cli -n 6 keys 'BGP_STATE_TABLE*'
echo "=== show warm_restart state"; show warm_restart state 2>&1 | head -40
echo "=== show warm_restart config"; show warm_restart config 2>&1 | head -20
echo "=== FRR graceful config"; vtysh -c 'show running-config' | grep -n -i -E 'graceful|router bgp|neighbor .* remote-as|preserve' 
echo "=== bgp neighbors GR"; vtysh -c 'show bgp neighbors' | grep -i -E 'BGP neighbor is|Graceful|restart|End-of-RIB' | head -60
echo "=== supervisord conf files"; ls /etc/supervisor/conf.d/; grep -n -E '^\[program|command=' /etc/supervisor/conf.d/*.conf | head -80
echo "=== start scripts"; ls /usr/bin/*.sh 2>/dev/null; ls /usr/bin | grep -i -E 'start|restart|warm|syncd' 
echo "=== /etc/sonic"; ls /etc/sonic
echo "=== version"; cat /etc/sonic/sonic_version.yml 2>/dev/null | head
echo "=== syncd cmdline"; ps -eo pid,lstart,args | grep -E 'syncd|orchagent|fpmsyncd|neighsyncd|bgpd|zebra' | grep -v grep
echo "=== rec sizes"; wc -l /var/log/swss/swss.rec /var/log/swss/sairedis.rec
echo "=== warmboot dir"; ls -la /var/warmboot /host/warmboot 2>&1
echo "=== fast-reboot present"; ls -la /usr/local/bin/fast-reboot /usr/local/bin/warm-reboot /usr/bin/syncd_request_shutdown /usr/bin/orchagent_restart_check 2>&1
echo "=== ip neigh count"; ip neigh | wc -l
echo "=== APPL NEIGH_TABLE count"; redis-cli -n 0 keys 'NEIGH_TABLE:*' | wc -l

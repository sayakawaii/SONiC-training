echo "=== $(date -u +%H:%M:%S) restore WARM_RESTART_TABLE to baseline"
for k in $(redis-cli -n 6 keys 'WARM_RESTART_TABLE|*'); do
  redis-cli -n 6 hset "$k" restore_count 0 >/dev/null
  redis-cli -n 6 hdel "$k" state >/dev/null
done
for m in bgp fdbsyncd intfmgrd vrfmgrd; do redis-cli -n 6 hset "WARM_RESTART_TABLE|$m" state disabled >/dev/null; done
redis-cli -n 6 del 'NEIGH_RESTORE_TABLE|Flags'
echo "=== STATE WARM_RESTART_ENABLE_TABLE"; redis-cli -n 6 keys 'WARM_RESTART_ENABLE_TABLE*'
echo "=== CONFIG WARM_RESTART"; redis-cli -n 4 keys 'WARM_RESTART*'
echo "=== STATE WARM_RESTART_TABLE"
for k in $(redis-cli -n 6 keys 'WARM_RESTART_TABLE|*' | sort); do echo "$k: $(redis-cli -n 6 hgetall "$k" | tr '\n' ' ')"; done
echo "=== NEIGH_RESTORE_TABLE"; redis-cli -n 6 keys 'NEIGH_RESTORE*'
echo "=== show warm_restart state"; show warm_restart state 2>&1 | grep -v sudo
echo "=== supervisorctl"; supervisorctl status
echo "=== bgp summary"; vtysh -c 'show ip bgp summary' | grep -E '^10\.|Total'
echo "=== route count FRR"; vtysh -c 'show ip route summary' | grep -E 'Totals|bgp|connected'
echo "=== APPL ROUTE: $(redis-cli -n 0 keys 'ROUTE_TABLE:*' | wc -l)  ASIC ROUTE_ENTRY: $(redis-cli -n 1 keys '*ROUTE_ENTRY*' | wc -l)  ASIC dbsize: $(redis-cli -n 1 dbsize)"
echo "=== kernel proto bgp: $(ip route show proto bgp | wc -l)"
echo "=== ip neigh: $(ip neigh show | grep -v FAILED | wc -l)  APPL NEIGH: $(redis-cli -n 0 keys 'NEIGH_TABLE:*' | wc -l)"
echo "=== PortInitDone: $(redis-cli -n 0 exists 'PORT_TABLE:PortInitDone')"
echo "=== Vlan104 / IPs"; ip -br addr | grep -E 'Vlan|Ethernet|Loopback'
echo "=== FRR running-config diff vs before-A1"
vtysh -c 'show running-config' | grep -v -E '^!|Building|Current configuration' > /tmp/frr-after-recover.txt
grep -v -E '^!|Building|Current configuration' /tmp/frr-before-A1.txt > /tmp/frr-before-clean.txt 2>/dev/null
diff /tmp/frr-before-clean.txt /tmp/frr-after-recover.txt && echo "no diff"
echo "=== GR mode"; vtysh -c 'show bgp neighbors 10.0.1.6 graceful-restart' | grep -iE 'Global|Local GR'
echo "=== ASIC object types"; redis-cli -n 1 keys 'ASIC_STATE:*' | cut -d: -f2 | sort | uniq -c

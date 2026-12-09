hostname; date
echo "== CONFIG keys"; redis-cli -n 4 keys '*' | sort | cut -d'|' -f1 | uniq -c
echo "== VXLAN/VRF/VNET config"; redis-cli -n 4 keys '*VXLAN*'; redis-cli -n 4 keys 'VRF*'; redis-cli -n 4 keys 'VNET*'; redis-cli -n 4 keys 'SRV6*'
echo "== loopback"; redis-cli -n 4 keys 'LOOPBACK_INTERFACE*'
echo "== bgp"; vtysh -c 'show ip bgp summary' | tail -15
echo "== procs"; ps aux | grep -E "vxlanmgrd|fdbsyncd|orchagent|fpmsyncd|zebra" | grep -v grep
echo "== sai tunnel objs"; redis-cli -n 1 keys '*TUNNEL*' | head
echo "== DEVICE_METADATA"; redis-cli -n 4 hgetall 'DEVICE_METADATA|localhost'
echo "== supervisor"; supervisorctl status 2>/dev/null | head -40

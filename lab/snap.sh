cnt() { grep -c . ; }
snap() {
  echo "=== SNAPSHOT $1 $(date -u +%T)"
  echo "cfgdb keys: $(redis-cli -n 4 keys '*' | cnt)"
  echo "cfgdb md5: $(for k in $(redis-cli -n 4 keys '*' | sort); do echo "$k"; t=$(redis-cli -n 4 type "$k"); if [ "$t" = hash ]; then redis-cli -n 4 hgetall "$k" | paste - - | sort; else redis-cli -n 4 get "$k"; fi; done | md5sum | cut -c1-32)"
  echo "appl PORT/VLAN*/LAG*/INTF: $(redis-cli -n 0 keys 'PORT_TABLE:*' | cnt)/$(redis-cli -n 0 keys 'VLAN*' | cnt)/$(redis-cli -n 0 keys 'LAG*' | cnt)/$(redis-cli -n 0 keys 'INTF_TABLE*' | cnt)"
  echo "asic VLAN/VLAN_MEMBER/BRIDGE_PORT/LAG/LAG_MEMBER/RIF: $(redis-cli -n 1 keys '*OBJECT_TYPE_VLAN:*' | cnt)/$(redis-cli -n 1 keys '*OBJECT_TYPE_VLAN_MEMBER:*' | cnt)/$(redis-cli -n 1 keys '*OBJECT_TYPE_BRIDGE_PORT:*' | cnt)/$(redis-cli -n 1 keys '*OBJECT_TYPE_LAG:*' | cnt)/$(redis-cli -n 1 keys '*OBJECT_TYPE_LAG_MEMBER:*' | cnt)/$(redis-cli -n 1 keys '*OBJECT_TYPE_ROUTER_INTERFACE:*' | cnt)"
  echo "kernel: $(ip -br link | grep -cE '^(Vlan|PortChannel)') vlan/pc netdevs; Ethernet0 mtu $(cat /sys/class/net/Ethernet0/mtu); Ethernet24 mtu $(cat /sys/class/net/Ethernet24/mtu) $(ip -br link show Ethernet24 | awk '{print $2}')"
  echo "bgp:"; vtysh -c 'show ip bgp summary' | grep -E '^10\.'
}
mark() { S0=$(wc -l < /var/log/swss/swss.rec); R0=$(wc -l < /var/log/swss/sairedis.rec); Y0=$(wc -l < /var/log/syslog); echo "=== MARK $(date -u +%T.%N | cut -c1-12)"; }
delta() {
  echo "--- swss.rec delta"; tail -n +$((S0+1)) /var/log/swss/swss.rec | cut -c1-220
  echo "--- sairedis.rec delta (no get/query/stats)"; tail -n +$((R0+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQ]\||\|p\||FLEX_COUNTER|SAI_OBJECT_TYPE_COUNTER' | cut -c1-240 | head -${1:-60}
  echo "--- syslog delta (swss daemons)"; tail -n +$((Y0+1)) /var/log/syslog | grep -E '#(orchagent|portmgrd|portsyncd|intfmgrd|vlanmgrd|teammgrd|teamsyncd|syncd|nbrmgrd|bgp|zebra)' | grep -vE 'zebra.*(rib|dplane)' | cut -c1-230 | head -${2:-60}
}

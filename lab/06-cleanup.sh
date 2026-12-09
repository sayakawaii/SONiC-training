echo "=== STATE BEFORE CLEANUP (base key VLAN_INTERFACE|Vlan300 already deleted, IP key still present)"
echo "CONFIG: [$(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')]"
echo "APPL:   [$(redis-cli -n 0 keys '*Vlan300*' | tr '\n' ' ')]"
echo "STATE:  [$(redis-cli -n 6 keys '*Vlan300*' | tr '\n' ' ')]"
ip -br addr show Vlan300
echo "=== syslog: intfmgrd since 04:43:38 (NOTICE+)"; awk '$3>="04:43:38"' /var/log/syslog | grep '#intfmgrd' | grep -v DEBUG | cut -c1-200 | head
mark
echo "### del VLAN_INTERFACE|Vlan300|10.99.0.1/24"
redis-cli -n 4 del 'VLAN_INTERFACE|Vlan300|10.99.0.1/24'
sleep 4
echo "CONFIG: [$(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')] APPL: [$(redis-cli -n 0 keys '*Vlan300*' | tr '\n' ' ')] STATE: [$(redis-cli -n 6 keys '*Vlan300*' | tr '\n' ' ')]"
ip -br addr show Vlan300
echo "### config vlan del 300"
config vlan del 300 2>&1
sleep 4
echo "CONFIG: [$(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')] APPL: [$(redis-cli -n 0 keys '*Vlan300*' | tr '\n' ' ')] STATE: [$(redis-cli -n 6 keys '*Vlan300*' | tr '\n' ' ')]"
ip link show Vlan300 2>&1 | head -1
delta 30 30
sleep 3
snap AFTER-CLEANUP
echo "=== intfmgrd LOGGER: $(redis-cli -n 4 hgetall 'LOGGER|intfmgrd' | paste - - | tr '\n' ' ')"
echo "=== route 10.99"; vtysh -c 'show ip route 10.99.0.0/24' 2>&1 | head -2; redis-cli -n 0 keys 'ROUTE_TABLE:10.99*'

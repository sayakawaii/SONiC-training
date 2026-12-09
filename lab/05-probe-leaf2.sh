echo "=== date"; date -u
echo "=== hostname"; hostname
echo "=== CONFIG_DB keys (sorted)"; redis-cli -n 4 keys '*' | sort
echo "=== CONFIG_DB PORT|Ethernet0"; redis-cli -n 4 hgetall 'PORT|Ethernet0'
echo "=== CONFIG_DB PORT count"; redis-cli -n 4 keys 'PORT|*' | wc -l
echo "=== PORT admin/mtu all"; for p in $(redis-cli -n 4 keys 'PORT|*' | sort -V); do echo "$p $(redis-cli -n 4 hget $p admin_status) $(redis-cli -n 4 hget $p mtu) $(redis-cli -n 4 hget $p lanes) $(redis-cli -n 4 hget $p alias)"; done
echo "=== APPL PORT_TABLE:Ethernet0"; redis-cli -n 0 hgetall 'PORT_TABLE:Ethernet0'
echo "=== APPL PORT_TABLE ConfigDone/InitDone"; redis-cli -n 0 hgetall 'PORT_TABLE:PortConfigDone'; redis-cli -n 0 hgetall 'PORT_TABLE:PortInitDone'
echo "=== APPL oper status"; for p in $(redis-cli -n 0 keys 'PORT_TABLE:Ethernet*' | sort -V); do echo "$p $(redis-cli -n 0 hget $p admin_status) $(redis-cli -n 0 hget $p oper_status) $(redis-cli -n 0 hget $p mtu)"; done
echo "=== STATE PORT_TABLE|Ethernet0"; redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet0'
echo "=== STATE keys"; redis-cli -n 6 keys '*' | sort
echo "=== APPL keys"; redis-cli -n 0 keys '*' | sed 's/:.*//' | sort | uniq -c
echo "=== INTF / VLAN / LAG in APPL"; redis-cli -n 0 keys 'INTF_TABLE*' | sort; redis-cli -n 0 keys 'VLAN*' | sort; redis-cli -n 0 keys 'LAG*' | sort
echo "=== ip link"; ip -br link
echo "=== ip addr"; ip -br addr
echo "=== bridge vlan"; bridge vlan show
echo "=== teamd"; ps -ef | grep -E 'teamd|mgrd|syncd' | grep -v grep
echo "=== bgp summary"; vtysh -c 'show ip bgp summary'
echo "=== platform files"; ls /usr/share/sonic/hwsku/ /usr/share/sonic/platform/ 2>&1; head -20 /usr/share/sonic/hwsku/port_config.ini 2>&1
echo "=== platform.json"; ls -la /usr/share/sonic/platform/platform.json /usr/share/sonic/hwsku/hwsku.json 2>&1
echo "=== rec sizes"; wc -l /var/log/swss/swss.rec /var/log/swss/sairedis.rec; ls -la /var/log/swss/
echo "=== loglevel"; redis-cli -n 4 keys 'LOGGER*'

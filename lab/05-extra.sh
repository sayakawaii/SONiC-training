echo "=== boot timeline (syslog + swss.rec)"
grep -m1 'handlePortConfigFromConfigDB' /var/log/syslog | cut -c1-160
grep -m1 'Get [0-9]* ports' /var/log/syslog | cut -c1-160
grep -m1 'PortConfigDone' /var/log/swss/swss.rec
grep -m1 'addPortBulk: Created ports' /var/log/syslog | cut -c1-120
grep -m1 'Create host interface for port Ethernet0' /var/log/syslog | cut -c1-160
grep -m1 'initPortsBulk took' /var/log/syslog | cut -c1-160
grep -m1 'PortInitDone' /var/log/syslog | cut -c1-160
grep -m1 'PortInitDone' /var/log/swss/swss.rec
grep -m1 -E '\|(INTF_TABLE|ROUTE_TABLE|NEIGH_TABLE|VLAN_TABLE)' /var/log/swss/swss.rec | cut -c1-160
grep -m1 'Starting portmgrd' /var/log/syslog | cut -c1-160
grep -m1 'Starting intfmgrd' /var/log/syslog | cut -c1-160
grep -m1 'Starting vlanmgrd' /var/log/syslog | cut -c1-160
echo "=== first HOSTIF failure at boot"; grep -m3 -E 'Failed to create host interface for port|ifup failed on vEthernet24' /var/log/syslog | cut -c1-200
echo "=== flex counter"; redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|PORT'; redis-cli -n 5 hgetall 'FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER' | paste - - ; redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PORT_STAT_COUNTER:*' | wc -l
echo "=== COUNTERS_DB keys"; redis-cli -n 2 keys '*' | sort | head -25
echo "=== COUNTERS port sample"; redis-cli -n 2 hmget COUNTERS:oid:0x1000000000005 SAI_PORT_STAT_IF_IN_UCAST_PKTS SAI_PORT_STAT_IF_OUT_UCAST_PKTS
echo "=== counterpoll"; counterpoll show 2>&1 | head -12
echo "=== STATE PORT_TABLE|Ethernet0 + APPL PORT_TABLE:Ethernet0 now"; redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet0' | paste - - | tr '\n' ' '; echo; redis-cli -n 0 hgetall 'PORT_TABLE:Ethernet0' | paste - - | tr '\n' ' '; echo
echo "=== ASIC port Ethernet0 full"; redis-cli -n 1 hgetall ASIC_STATE:SAI_OBJECT_TYPE_PORT:oid:0x1000000000005 | paste - -
echo "=== ASIC hostif Ethernet0"; for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_HOSTIF:*'); do n=$(redis-cli -n 1 hget $k SAI_HOSTIF_ATTR_NAME); [ "$n" = Ethernet0 ] && echo $k && redis-cli -n 1 hgetall $k | paste - -; done
echo "=== supervisor swss programs order"; grep -E '^\[program:|^priority' /etc/supervisor/conf.d/supervisord.conf | paste - - | head -40
echo "=== teamd feature"; redis-cli -n 4 hgetall 'FEATURE|teamd' | paste - - | tr '\n' ' '

snap BEFORE
echo "=== ORIGINAL"; redis-cli -n 4 hgetall 'PORT|Ethernet0'; redis-cli -n 0 hmget PORT_TABLE:Ethernet0 mtu admin_status oper_status flap_count
OID=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0); echo "Ethernet0 oid $OID"
redis-cli -n 1 hget "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$OID" SAI_PORT_ATTR_MTU

echo; echo "########## CASE MTU: config interface mtu Ethernet0 1500"
mark
config interface mtu Ethernet0 1500 2>&1
sleep 3
echo "CONFIG mtu=$(redis-cli -n 4 hget 'PORT|Ethernet0' mtu) APPL mtu=$(redis-cli -n 0 hget PORT_TABLE:Ethernet0 mtu) STATE mtu=$(redis-cli -n 6 hget 'PORT_TABLE|Ethernet0' mtu) kernel=$(cat /sys/class/net/Ethernet0/mtu) ASIC=$(redis-cli -n 1 hget "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$OID" SAI_PORT_ATTR_MTU)"
for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_ROUTER_INTERFACE:*'); do p=$(redis-cli -n 1 hget $k SAI_ROUTER_INTERFACE_ATTR_PORT_ID); [ "$p" = "$OID" ] && echo "RIF $k MTU=$(redis-cli -n 1 hget $k SAI_ROUTER_INTERFACE_ATTR_MTU)"; done
delta
echo; echo "########## RESTORE MTU 9100"
mark
config interface mtu Ethernet0 9100 2>&1
sleep 2
redis-cli -n 4 hdel 'PORT|Ethernet0' mtu   # original key had no mtu field
sleep 2
echo "CONFIG mtu=$(redis-cli -n 4 hget 'PORT|Ethernet0' mtu) APPL mtu=$(redis-cli -n 0 hget PORT_TABLE:Ethernet0 mtu) kernel=$(cat /sys/class/net/Ethernet0/mtu) ASIC=$(redis-cli -n 1 hget "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$OID" SAI_PORT_ATTR_MTU)"
delta 20 20

echo; echo "########## CASE SHUT: config interface shutdown Ethernet0"
mark
config interface shutdown Ethernet0 2>&1
sleep 4
echo "APPL: $(redis-cli -n 0 hmget PORT_TABLE:Ethernet0 admin_status oper_status flap_count last_down_time | tr '\n' ' ')"
echo "STATE: $(redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet0' | paste - - | tr '\n' ' ')"
echo "kernel: $(ip -br link show Ethernet0)"
echo "ASIC ADMIN_STATE=$(redis-cli -n 1 hget "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$OID" SAI_PORT_ATTR_ADMIN_STATE)"
vtysh -c 'show ip bgp summary' | grep -E '^10\.0\.1\.2'
delta 40 60
echo; echo "########## STARTUP Ethernet0"
mark
config interface startup Ethernet0 2>&1
sleep 6
echo "APPL: $(redis-cli -n 0 hmget PORT_TABLE:Ethernet0 admin_status oper_status flap_count last_up_time | tr '\n' ' ')"
echo "STATE: $(redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet0' | paste - - | tr '\n' ' ')"
delta 30 40
echo "=== CONFIG PORT|Ethernet0 after"; redis-cli -n 4 hgetall 'PORT|Ethernet0'

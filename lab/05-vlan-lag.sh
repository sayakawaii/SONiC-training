snap BEFORE
echo "=== ORIGINAL Ethernet24"; redis-cli -n 4 hgetall 'PORT|Ethernet24' | paste - - | tr '\n' ' '; echo; redis-cli -n 0 hmget PORT_TABLE:Ethernet24 admin_status mtu oper_status | tr '\n' ' '; echo
OID=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet24); echo "Ethernet24 oid $OID"

echo; echo "########## CASE VLAN: config vlan add 300 ; config vlan member add -u 300 Ethernet24"
mark
config vlan add 300 2>&1
sleep 2
config vlan member add -u 300 Ethernet24 2>&1
sleep 4
echo "CONFIG: $(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')"
echo "APPL VLAN_TABLE:Vlan300: $(redis-cli -n 0 hgetall VLAN_TABLE:Vlan300 | paste - - | tr '\n' ' ')"
echo "APPL VLAN_MEMBER_TABLE:Vlan300:Ethernet24: $(redis-cli -n 0 hgetall VLAN_MEMBER_TABLE:Vlan300:Ethernet24 | paste - - | tr '\n' ' ')"
echo "STATE: $(redis-cli -n 6 keys '*Vlan300*' | tr '\n' ' ')"
echo "kernel:"; ip -d link show Vlan300 | head -3; bridge vlan show dev Ethernet24; ip link show Ethernet24 | head -1
echo "ASIC VLAN 300:"; for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_VLAN:*'); do v=$(redis-cli -n 1 hget $k SAI_VLAN_ATTR_VLAN_ID); [ "$v" = 300 ] && echo "$k" && VOID=${k##*VLAN:}; done
for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_BRIDGE_PORT:*'); do p=$(redis-cli -n 1 hget $k SAI_BRIDGE_PORT_ATTR_PORT_ID); [ "$p" = "$OID" ] && echo "$k" && redis-cli -n 1 hgetall $k | paste - - ; done
for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_VLAN_MEMBER:*'); do v=$(redis-cli -n 1 hget $k SAI_VLAN_MEMBER_ATTR_VLAN_ID); [ "$v" = "$VOID" ] && echo "$k" && redis-cli -n 1 hgetall $k | paste - - ; done
echo "PVID ASIC: $(redis-cli -n 1 hget "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$OID" SAI_PORT_ATTR_PORT_VLAN_ID)"
delta 40 40

echo; echo "########## RESTORE VLAN"
mark
config vlan member del 300 Ethernet24 2>&1
sleep 2
config vlan del 300 2>&1
sleep 4
echo "CONFIG: [$(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')] APPL: [$(redis-cli -n 0 keys '*Vlan300*' | tr '\n' ' ')] STATE: [$(redis-cli -n 6 keys '*Vlan300*' | tr '\n' ' ')]"
ip link show Vlan300 2>&1 | head -1; bridge vlan show dev Ethernet24; ip link show Ethernet24 | head -1
delta 30 30

echo; echo "########## CASE LAG: config portchannel add PortChannel99 ; member add Ethernet24"
mark
config portchannel add PortChannel99 2>&1
sleep 3
config portchannel member add PortChannel99 Ethernet24 2>&1
sleep 6
echo "CONFIG: $(redis-cli -n 4 keys '*PortChannel99*' | tr '\n' ' ')"; redis-cli -n 4 hgetall 'PORTCHANNEL|PortChannel99' | paste - - | tr '\n' ' '; echo
echo "APPL LAG_TABLE: $(redis-cli -n 0 hgetall LAG_TABLE:PortChannel99 | paste - - | tr '\n' ' ')"
echo "APPL LAG_MEMBER_TABLE: $(redis-cli -n 0 hgetall LAG_MEMBER_TABLE:PortChannel99:Ethernet24 | paste - - | tr '\n' ' ')"
echo "APPL PORT_TABLE:Ethernet24: $(redis-cli -n 0 hmget PORT_TABLE:Ethernet24 admin_status mtu oper_status | tr '\n' ' ')"
echo "STATE LAG_TABLE: $(redis-cli -n 6 hgetall 'LAG_TABLE|PortChannel99' | paste - - | tr '\n' ' ')"
echo "STATE keys: $(redis-cli -n 6 keys '*PortChannel99*' | tr '\n' ' ')"
echo "processes:"; ps -ef | grep -E 'teamd .*PortChannel99' | grep -v grep | cut -c1-250
echo "kernel:"; ip -d link show PortChannel99 | head -3; ip link show Ethernet24 | head -1
echo "teamdctl state:"; teamdctl PortChannel99 state 2>&1 | head -30
echo "ASIC LAG:"; for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_LAG*'); do echo "$k"; redis-cli -n 1 hgetall $k | paste - -; done
delta 40 50

echo; echo "########## RESTORE LAG"
mark
config portchannel member del PortChannel99 Ethernet24 2>&1
sleep 3
config portchannel del PortChannel99 2>&1
sleep 5
echo "CONFIG: [$(redis-cli -n 4 keys '*PortChannel99*' | tr '\n' ' ')] APPL: [$(redis-cli -n 0 keys '*PortChannel99*' | tr '\n' ' ')] STATE: [$(redis-cli -n 6 keys '*PortChannel99*' | tr '\n' ' ')]"
echo "teamd procs: $(ps -ef | grep -c '[t]eamd .*PortChannel99')"; ip link show PortChannel99 2>&1 | head -1; ip link show Ethernet24 | head -1
echo "APPL PORT_TABLE:Ethernet24: $(redis-cli -n 0 hmget PORT_TABLE:Ethernet24 admin_status mtu oper_status | tr '\n' ' ')"
delta 30 30
snap AFTER

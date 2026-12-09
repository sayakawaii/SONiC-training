snap BEFORE
echo "=== ORIGINAL LOGGER|intfmgrd"; redis-cli -n 4 hgetall 'LOGGER|intfmgrd' | paste - - | tr '\n' ' '; echo
echo "=== ORIGINAL Ethernet28: CONFIG $(redis-cli -n 4 hgetall 'PORT|Ethernet28' | paste - - | tr '\n' ' ') | APPL mtu $(redis-cli -n 0 hget PORT_TABLE:Ethernet28 mtu) | STATE mtu $(redis-cli -n 6 hget 'PORT_TABLE|Ethernet28' mtu) | kernel $(cat /sys/class/net/Ethernet28/mtu)"
which swssloglevel
swssloglevel -l DEBUG -c intfmgrd 2>&1
sleep 2

echo; echo "########## STEP1: write VLAN_INTERFACE before VLAN exists (same keys 'config interface ip add' writes)"
mark
redis-cli -n 4 hset 'VLAN_INTERFACE|Vlan300' NULL NULL
redis-cli -n 4 hset 'VLAN_INTERFACE|Vlan300|10.99.0.1/24' NULL NULL
sleep 5
echo "CONFIG: $(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')"
echo "APPL INTF: [$(redis-cli -n 0 keys 'INTF_TABLE:Vlan300*' | tr '\n' ' ')]  STATE VLAN: [$(redis-cli -n 6 keys 'VLAN_TABLE|Vlan300' | tr '\n' ' ')]  STATE INTF: [$(redis-cli -n 6 keys 'INTERFACE_TABLE|Vlan300*' | tr '\n' ' ')]"
ip addr show Vlan300 2>&1 | head -2
echo "--- intfmgrd debug lines (count by message)"; tail -n +$((Y0+1)) /var/log/syslog | grep '#intfmgrd' | sed -E 's/^.{16}//' | cut -c1-160 | sort | uniq -c | sort -rn | head -10
echo "--- first 6 intfmgrd lines"; tail -n +$((Y0+1)) /var/log/syslog | grep '#intfmgrd' | head -6 | cut -c1-200

echo; echo "########## STEP2: config vlan add 300 (VLAN appears; intfmgrd retry should now succeed)"
mark
config vlan add 300 2>&1
sleep 4
echo "STATE VLAN_TABLE|Vlan300: $(redis-cli -n 6 hgetall 'VLAN_TABLE|Vlan300' | paste - - | tr '\n' ' ')"
echo "STATE INTERFACE_TABLE: $(for k in $(redis-cli -n 6 keys 'INTERFACE_TABLE|Vlan300*'); do echo -n "$k=$(redis-cli -n 6 hgetall "$k" | paste - - | tr '\n' ' ') ; "; done)"
echo "APPL INTF: $(for k in $(redis-cli -n 0 keys 'INTF_TABLE:Vlan300*'); do echo -n "$k=$(redis-cli -n 0 hgetall "$k" | paste - - | tr '\n' ' ') ; "; done)"
echo "kernel:"; ip addr show Vlan300 | head -4
echo "ASIC RIF for Vlan300:"; for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_ROUTER_INTERFACE:*'); do t=$(redis-cli -n 1 hget $k SAI_ROUTER_INTERFACE_ATTR_TYPE); [ "$t" = SAI_ROUTER_INTERFACE_TYPE_VLAN ] && echo "$k $(redis-cli -n 1 hget $k SAI_ROUTER_INTERFACE_ATTR_VLAN_ID)"; done
delta 30 40
echo "--- intfmgrd lines"; tail -n +$((Y0+1)) /var/log/syslog | grep '#intfmgrd' | grep -v 'is not ready' | head -15 | cut -c1-200
echo "--- vlanmgrd lines"; tail -n +$((Y0+1)) /var/log/syslog | grep '#vlanmgrd' | head -10 | cut -c1-200

echo; echo "########## STEP3: config vlan member add -u 300 Ethernet24 (vlanmgrd kernel commands)"
mark
config vlan member add -u 300 Ethernet24 2>&1
sleep 4
echo "kernel:"; ip -br link show Ethernet24; bridge vlan show dev Ethernet24; ip -d link show Ethernet24 | grep -o 'master [A-Za-z0-9]*'
echo "STATE VLAN_MEMBER_TABLE: $(redis-cli -n 6 keys 'VLAN_MEMBER_TABLE|Vlan300*' | tr '\n' ' ')"
echo "APPL VLAN_MEMBER_TABLE: $(redis-cli -n 0 keys 'VLAN_MEMBER_TABLE:Vlan300*' | tr '\n' ' ')"
echo "Vlan300 oper: $(ip -br link show Vlan300)"
delta 20 20
echo "--- ip route Vlan300 (kernel) / vtysh"; ip route show dev Vlan300; vtysh -c 'show ip route 10.99.0.0/24' | head -6

echo; echo "########## STEP4 (drift): ip link set Ethernet28 mtu 1500 directly in kernel"
mark
ip link set dev Ethernet28 mtu 1500
sleep 3
echo "CONFIG mtu=[$(redis-cli -n 4 hget 'PORT|Ethernet28' mtu)] APPL mtu=$(redis-cli -n 0 hget PORT_TABLE:Ethernet28 mtu) STATE mtu=$(redis-cli -n 6 hget 'PORT_TABLE|Ethernet28' mtu) kernel=$(cat /sys/class/net/Ethernet28/mtu) ASIC=$(redis-cli -n 1 hget "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet28)" SAI_PORT_ATTR_MTU)"
show interfaces status Ethernet28 2>&1 | tail -2
delta 10 10
echo "--- restore drift"
ip link set dev Ethernet28 mtu 9100
sleep 2
echo "APPL mtu=$(redis-cli -n 0 hget PORT_TABLE:Ethernet28 mtu) STATE mtu=$(redis-cli -n 6 hget 'PORT_TABLE|Ethernet28' mtu) kernel=$(cat /sys/class/net/Ethernet28/mtu)"

echo; echo "########## RESTORE"
mark
config interface ip remove Vlan300 10.99.0.1/24 2>&1
sleep 3
echo "CONFIG after ip remove: $(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')"
redis-cli -n 4 exists 'VLAN_INTERFACE|Vlan300' | grep -q 1 && { echo "deleting leftover VLAN_INTERFACE|Vlan300"; redis-cli -n 4 del 'VLAN_INTERFACE|Vlan300'; sleep 2; }
config vlan member del 300 Ethernet24 2>&1
sleep 2
config vlan del 300 2>&1
sleep 3
swssloglevel -l NOTICE -c intfmgrd 2>&1
sleep 1
echo "CONFIG: [$(redis-cli -n 4 keys '*Vlan300*' | tr '\n' ' ')] APPL: [$(redis-cli -n 0 keys '*Vlan300*' | tr '\n' ' ')] STATE: [$(redis-cli -n 6 keys '*Vlan300*' | tr '\n' ' ')]"
echo "LOGGER|intfmgrd: $(redis-cli -n 4 hgetall 'LOGGER|intfmgrd' | paste - - | tr '\n' ' ')"
ip link show Vlan300 2>&1 | head -1; bridge vlan show dev Ethernet24; ip -br link show Ethernet24
delta 30 30
sleep 3
snap AFTER

echo "=== start.sh"; cat /usr/bin/start.sh
echo "=== orchagent.sh"; cat /usr/bin/orchagent.sh
echo "=== trace INTERFACE Ethernet0 10.0.1.1/31"
echo "--- CONFIG_DB(4)"; redis-cli -n 4 keys 'INTERFACE|Ethernet0*'; redis-cli -n 4 hgetall 'INTERFACE|Ethernet0|10.0.1.1/31'
echo "--- APPL_DB(0)"; redis-cli -n 0 keys 'INTF_TABLE:Ethernet0*'; redis-cli -n 0 hgetall 'INTF_TABLE:Ethernet0:10.0.1.1/31'
echo "--- STATE_DB(6)"; redis-cli -n 6 keys 'INTERFACE_TABLE|Ethernet0*'; redis-cli -n 6 hgetall 'INTERFACE_TABLE|Ethernet0|10.0.1.1/31'
echo "--- ASIC_DB(1) route entries 10.0.1"; redis-cli -n 1 --scan --pattern '*ROUTE_ENTRY*10.0.1.*'
for k in $(redis-cli -n 1 --scan --pattern '*ROUTE_ENTRY*10.0.1.*'); do echo "## $k"; redis-cli -n 1 hgetall "$k"; done
echo "--- RIF"; for k in $(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTER_INTERFACE:*'); do echo "## $k"; redis-cli -n 1 hgetall "$k" | paste - - | head -6; done
echo "--- swss.rec INTF_TABLE Ethernet0"; grep 'INTF_TABLE:Ethernet0' /var/log/swss/swss.rec | head
echo "--- sairedis.rec ROUTE 10.0.1.1/32"; grep -m3 '10.0.1.1/32' /var/log/swss/sairedis.rec
echo "=== key samples"
echo "--- db0"; redis-cli -n 0 --scan | grep -v BUFFER | sort | head -20
echo "--- db1"; redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY*' | head -3; redis-cli -n 1 keys 'VIDTORID'; redis-cli -n 1 hlen VIDTORID
echo "--- db2"; redis-cli -n 2 --scan | sort; redis-cli -n 2 hlen COUNTERS_PORT_NAME_MAP
echo "--- db5"; redis-cli -n 5 --scan | sort | head -8
echo "--- db6"; redis-cli -n 6 --scan | grep -v -E 'BUFFER_MAX|COPP' | sort | head -30
echo "--- db14"; redis-cli -n 14 --scan | sort | head -5; redis-cli -n 14 hgetall "$(redis-cli -n 14 --scan | head -1)"
echo "--- STATE WARM_RESTART_TABLE"; redis-cli -n 6 keys 'WARM_RESTART_TABLE*' | sort
echo "=== redis clients by name"; redis-cli client list | grep -o 'name=[^ ]*' | sort | uniq -c
echo "=== redis client count"; redis-cli client list | wc -l
echo "=== redis-server version"; redis-server --version
echo "=== vtysh show version"; vtysh -c 'show version' | head -3
echo "=== frr config"; ls /etc/frr; head -30 /etc/frr/bgpd.conf 2>/dev/null || vtysh -c 'show running-config' | head -40
echo "=== ip link count"; ip -br link | head -20
echo "=== show runningconfiguration"; show runningconfiguration all 2>&1 | head -5
echo "=== config --help"; config --help 2>&1 | sed -n '1,60p'
echo "=== show --help"; show --help 2>&1 | sed -n '1,80p'

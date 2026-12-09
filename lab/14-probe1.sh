hostname
vtysh -c 'show ip route' | tail -20
vtysh -c 'show running-config' | sed -n '/router bgp/,$p' | head -60
ping -c1 -W1 10.255.1.4 | tail -2
ip -d link show type vxlan; ip link show Bridge 2>&1 | head -3
redis-cli -n 4 keys 'VLAN*'; redis-cli -n 4 keys 'BGP*' | head
cat /etc/sonic/frr/*.conf 2>/dev/null | head -5; ls /etc/frr
redis-cli -n 1 hgetall 'ASIC_STATE:SAI_OBJECT_TYPE_SWITCH:'$(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_SWITCH:*' | head -1 | cut -d: -f3) | head -40

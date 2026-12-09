echo "### $(hostname) phase2 $(date +%T)"
vtysh -c 'conf t' -c 'router bgp 65100' -c 'neighbor @PEER@ remote-as 65100' -c 'address-family ipv4 unicast' -c 'no neighbor @PEER@ activate' -c 'exit-address-family' -c 'address-family l2vpn evpn' -c 'neighbor @PEER@ activate' -c 'advertise-all-vni' -c 'exit-address-family'
vtysh -c 'show running-config' | sed -n '/router bgp/,/^exit/p'

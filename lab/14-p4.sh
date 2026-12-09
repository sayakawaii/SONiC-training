echo "### $(hostname) phase4 ordering $(date +%T)"
W0=$(wc -l < /var/log/swss/swss.rec); S0=$(wc -l < /var/log/swss/sairedis.rec); Y0=$(wc -l < /var/log/syslog)
redis-cli -n 4 hset 'VXLAN_TUNNEL_MAP|vtep|map_10200_Vlan200' vlan Vlan200 vni 10200
sleep 3; echo "-- after map only (no Vlan200):"; redis-cli -n 0 keys 'VXLAN_TUNNEL_MAP_TABLE*'; ip -br link show vtep-200 2>&1
config vlan add 200; sleep 3; echo "-- after config vlan add 200:"; redis-cli -n 0 keys 'VXLAN_TUNNEL_MAP_TABLE*'; ip -br link show vtep-200
tail -n +$((W0+1)) /var/log/swss/swss.rec | grep -iE 'VXLAN|VLAN_TABLE:Vlan200' | cut -c1-200
echo "### phase4 L3VNI $(date +%T)"
W1=$(wc -l < /var/log/swss/swss.rec); S1=$(wc -l < /var/log/swss/sairedis.rec)
config vlan add 999
config vxlan map add vtep 999 10999
config vrf add Vrf-evpn
config vrf add_vrf_vni_map Vrf-evpn 10999; echo rc=$?
sleep 4
redis-cli -n 4 hgetall 'VRF|Vrf-evpn' | paste - -
for k in $(redis-cli -n 0 keys 'VXLAN_VRF_TABLE*'; redis-cli -n 0 keys 'VRF_TABLE:Vrf-evpn'); do echo $k; redis-cli -n 0 hgetall $k | paste - -; done
tail -n +$((W1+1)) /var/log/swss/swss.rec | grep -iE 'VRF|VXLAN' | cut -c1-200
tail -n +$((S1+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQp]\|' | grep -iE 'TUNNEL|VIRTUAL_ROUTER' | cut -c1-330
vtysh -c 'show evpn vni'
show vxlan vrfvnimap 2>&1 | tail -6
tail -n +$((Y0+1)) /var/log/syslog | grep -iE 'vxlan|vrf|tunnel' | grep -v DEBUG | cut -c1-220 | tail -15

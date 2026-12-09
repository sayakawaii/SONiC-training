echo "### $(hostname) observe $(date +%T)"
vtysh -c 'show bgp l2vpn evpn summary' | grep -E 'Neighbor|172\.'
vtysh -c 'show evpn vni'
vtysh -c 'show evpn vni 10100' | head -20
vtysh -c 'show bgp l2vpn evpn route' | grep -vE '^$'
vtysh -c 'show evpn mac vni 10100'
echo "== kernel fdb"; bridge fdb show dev vtep-100
echo "== APPL"; for k in $(redis-cli -n 0 keys 'VXLAN_REMOTE_VNI_TABLE*'; redis-cli -n 0 keys 'VXLAN_FDB_TABLE*'); do echo "$k"; redis-cli -n 0 hgetall "$k" | paste - -; done
echo "== STATE"; redis-cli -n 6 keys '*VXLAN*'; for k in $(redis-cli -n 6 keys 'VXLAN_TUNNEL_TABLE*'); do echo $k; redis-cli -n 6 hgetall $k | paste - -; done
echo "== ASIC new types"; redis-cli -n 1 --scan --pattern 'ASIC_STATE:*' | cut -d: -f2 | sort | uniq -c | grep -E 'TUNNEL|BRIDGE_PORT|VLAN_MEMBER|FDB|NEXT_HOP'
for k in $(redis-cli -n 1 keys '*FDB_ENTRY*'); do echo "$k"; redis-cli -n 1 hgetall "$k" | paste - -; done
echo "== syslog"; grep -iE 'vxlan|tunnel|evpn|remote' /var/log/syslog | grep -E "$(date +'%b %e %H'):(39|4[0-9])" | grep -vi 'zebra.*debug' | cut -c1-230 | tail -25

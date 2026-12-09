echo "### $(hostname) phase1 $(date +%T)"
S0=$(wc -l < /var/log/swss/sairedis.rec); W0=$(wc -l < /var/log/swss/swss.rec); Y0=$(wc -l < /var/log/syslog)
set -x
config vlan add 100
[ "$(hostname)" = spine4 ] && config vlan member add -u 100 Ethernet16
config vxlan add vtep @VTEP@
config vxlan evpn_nvo add nvo vtep
config vxlan map add vtep 100 10100
set +x
sleep 4
echo "== CONFIG_DB"; for k in $(redis-cli -n 4 keys 'VXLAN*'); do echo "$k"; redis-cli -n 4 hgetall "$k" | paste - -; done
echo "== APPL_DB"; for k in $(redis-cli -n 0 keys '*VXLAN*'); do echo "$k"; redis-cli -n 0 hgetall "$k" | paste - -; done
echo "== STATE_DB"; for k in $(redis-cli -n 6 keys '*VXLAN*'; redis-cli -n 6 keys '*NEIGH_SUPPRESS*'); do echo "$k"; redis-cli -n 6 hgetall "$k" | paste - -; done
echo "== ASIC_DB"; for k in $(redis-cli -n 1 keys '*TUNNEL*'); do echo "$k"; redis-cli -n 1 hgetall "$k" | paste - -; done
echo "== kernel"; ip -d link show vtep-100 | head -4; bridge vlan show dev vtep-100; bridge link show dev vtep-100
echo "== show vxlan"; show vxlan interface 2>&1; show vxlan vlanvnimap 2>&1
echo "== sairedis new"; tail -n +$((S0+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQp]\|' | grep -iE 'TUNNEL|BRIDGE_PORT|VLAN' | cut -c1-300
echo "== swss.rec new"; tail -n +$((W0+1)) /var/log/swss/swss.rec | grep -i vxlan | cut -c1-250
echo "== syslog new"; tail -n +$((Y0+1)) /var/log/syslog | grep -iE 'vxlan|tunnel|evpn' | cut -c1-250 | head -30

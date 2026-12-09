cat > /tmp/frr-apply.sh <<'EOF'
vtysh -c 'configure terminal' \
      -c 'router bgp 65104' \
      -c 'bgp router-id 10.255.2.4' \
      -c 'no bgp ebgp-requires-policy' \
      -c 'neighbor 10.0.1.6 remote-as 65100' \
      -c 'neighbor 10.0.2.6 remote-as 65100' \
      -c 'neighbor 10.0.3.6 remote-as 65100' \
      -c 'neighbor 10.0.4.6 remote-as 65100' \
      -c 'neighbor 10.0.1.6 timers connect 5' \
      -c 'neighbor 10.0.1.6 timers 1 3' \
      -c 'neighbor 10.0.2.6 timers connect 5' \
      -c 'neighbor 10.0.2.6 timers 1 3' \
      -c 'neighbor 10.0.3.6 timers connect 5' \
      -c 'neighbor 10.0.3.6 timers 1 3' \
      -c 'neighbor 10.0.4.6 timers connect 5' \
      -c 'neighbor 10.0.4.6 timers 1 3' \
      -c 'address-family ipv4 unicast' \
      -c 'network 10.255.2.4/32' \
      -c 'network 192.168.4.0/24' \
      -c 'maximum-paths 8' \
      -c 'exit-address-family'
EOF
ts(){ date -u +%H:%M:%S.%N | cut -c1-12; }
st(){ echo "$(ts) appl_routes=$(redis-cli -n 0 keys 'ROUTE_TABLE:*'|wc -l) asic_routes=$(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*'|wc -l) asic_keys=$(redis-cli -n 1 dbsize) neigh=$(redis-cli -n 0 keys 'NEIGH_TABLE:*'|wc -l) portinit=$(redis-cli -n 0 exists 'PORT_TABLE:PortInitDone') est=$(vtysh -c 'show ip bgp summary' 2>/dev/null | awk '$1 ~ /^10\.0\./ && $10 ~ /^[0-9]+$/' | wc -l) oa=$(supervisorctl status orchagent | awk '{print $2}') syncd=$(supervisorctl status syncd | awk '{print $2}')"; }
echo "=== RECOVER pre"; st
echo "CONFIG_DB keys: $(redis-cli -n 4 dbsize)"
echo "=== 1. warm_restart flags back to original (absent)"
redis-cli -n 6 del 'WARM_RESTART_ENABLE_TABLE|swss' 'WARM_RESTART_ENABLE_TABLE|bgp'
redis-cli -n 4 del 'WARM_RESTART|bgp'
echo "=== 2. $(ts) stop swss/syncd/frr-routing daemons (keep redis, rsyslog, mgmtd, staticd)"
supervisorctl stop fabricmgrd tunnelmgrd natsyncd natmgrd sflowmgrd vxlanmgrd nbrmgrd buffermgrd bgpd zebra vlanmgrd intfmgrd portmgrd vrfmgrd teammgrd fpmsyncd teamsyncd fdbsyncd neighsyncd coppmgrd orchagent portsyncd syncd
echo "=== 3. $(ts) flush DBs like swss.sh cold start"
for d in APPL_DB ASIC_DB COUNTERS_DB FLEX_COUNTER_DB GB_ASIC_DB GB_COUNTERS_DB RESTAPI_DB APPL_STATE_DB; do echo "$d $(sonic-db-cli $d FLUSHDB 2>&1)"; done
sonic-db-cli STATE_DB eval "
local pats = {'PORT_TABLE*','MGMT_PORT_TABLE*','VLAN_TABLE*','VLAN_MEMBER_TABLE*','LAG_TABLE*','LAG_MEMBER_TABLE*','INTERFACE_TABLE*','MIRROR_SESSION*','VRF_TABLE*','FDB_TABLE*','FG_ROUTE_TABLE*','BUFFER_POOL*','BUFFER_PROFILE*','MUX_CABLE_TABLE*','ADVERTISE_NETWORK_TABLE*','VXLAN_TUNNEL_TABLE*','VNET_ROUTE*','VRF_OBJECT_TABLE*','BFD_SESSION_TABLE*','FABRIC_PORT_TABLE*','TUNNEL_DECAP_TABLE*','TUNNEL_DECAP_TERM_TABLE*','COPP_TRAP_TABLE*','NEIGH_RESTORE_TABLE*'}
local n = 0
for _, p in ipairs(pats) do for _, k in ipairs(redis.call('keys', p)) do redis.call('del', k); n = n + 1 end end
return n" 0
echo "=== 4. $(ts) start in start.sh order"
for p in syncd portsyncd orchagent coppmgrd neighsyncd fdbsyncd teamsyncd fpmsyncd teammgrd vrfmgrd portmgrd intfmgrd vlanmgrd zebra; do supervisorctl start $p; done
supervisorctl start bgpd
for p in buffermgrd nbrmgrd vxlanmgrd sflowmgrd natmgrd natsyncd tunnelmgrd fabricmgrd; do supervisorctl start $p; done
sleep 3
bash /tmp/frr-apply.sh
echo "=== $(ts) bgp config re-applied"
for i in $(seq 1 30); do st; sleep 2; done

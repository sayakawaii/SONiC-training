echo "=== supervisord.conf"; cat /etc/supervisor/conf.d/supervisord.conf
echo "=== ls /usr/bin/start.sh"; ls -l /usr/bin/start.sh 2>&1
echo "=== keys by table prefix per db"
for n in 0 1 2 4 5 6 14; do echo "--- db $n"; redis-cli -n $n --scan | sed -E 's/[:|].*//' | sort | uniq -c | sort -rn | head -25; done
echo "=== ASIC_DB object types"; redis-cli -n 1 --scan --pattern 'ASIC_STATE:*' | cut -d: -f2 | sort | uniq -c | sort -rn
echo "=== FEATURE table"; for k in $(redis-cli -n 4 keys 'FEATURE|*' | sort); do echo "$k state=$(redis-cli -n 4 hget $k state)"; done
echo "=== DEVICE_METADATA"; redis-cli -n 4 hgetall 'DEVICE_METADATA|localhost'
echo "=== CONFIG_DB PORT|Ethernet0"; redis-cli -n 4 hgetall 'PORT|Ethernet0'
echo "=== APPL_DB PORT_TABLE:Ethernet0"; redis-cli -n 0 hgetall 'PORT_TABLE:Ethernet0'
echo "=== STATE_DB PORT_TABLE|Ethernet0"; redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet0'
echo "=== COUNTERS_PORT_NAME_MAP Ethernet0"; redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0
echo "=== ASIC port attrs"; oid=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0); redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$oid"
echo "=== INTERFACE keys"; redis-cli -n 4 keys 'INTERFACE*' | sort
echo "=== BGP_NEIGHBOR keys"; redis-cli -n 4 keys 'BGP_NEIGHBOR*' | sort
echo "=== config_db.json head"; ls -l /etc/sonic/; python3 -c "import json;d=json.load(open('/etc/sonic/config_db.json'));print(sorted(d.keys()));print(json.dumps(d.get('DEVICE_METADATA'),indent=2));print(json.dumps({'PORT':{'Ethernet0':d['PORT']['Ethernet0']}},indent=2));print(json.dumps({k:v for k,v in d.get('INTERFACE',{}).items() if 'Ethernet0' in k},indent=2))" 2>&1
echo "=== LOGGER"; redis-cli -n 4 hgetall 'LOGGER|orchagent'
echo "=== log dir"; ls -la /var/log /var/log/swss 2>&1
echo "=== syslog tail sample"; grep -m5 -E 'orchagent|syncd' /var/log/syslog
echo "=== show version"; show version 2>&1 | head -30
echo "=== show interfaces status"; show interfaces status 2>&1 | head -12
echo "=== show ip bgp summary"; vtysh -c 'show ip bgp summary' 2>&1 | head -25
echo "=== sonic-cfggen"; sonic-cfggen -d -v DEVICE_METADATA.localhost.hostname 2>&1; sonic-cfggen -d --var-json PORT 2>&1 | head -12
echo "=== redis-cli monitor-free sample: swss.rec tail"; tail -5 /var/log/swss/swss.rec
echo "=== sairedis.rec tail"; tail -5 /var/log/swss/sairedis.rec
echo "=== which cmds"; which show config sonic-cfggen sonic-db-cli vtysh swssloglevel redis-cli 2>&1
echo "=== sonic-db-cli"; sonic-db-cli CONFIG_DB hget 'DEVICE_METADATA|localhost' hwsku 2>&1

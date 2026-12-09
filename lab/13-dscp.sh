echo "##### $(date -u) BASELINE"
redis-cli -n 4 keys '*' | sort > /tmp/lab13_cfg_keys_before.txt; wc -l < /tmp/lab13_cfg_keys_before.txt
md5sum /tmp/lab13_cfg_keys_before.txt
echo "DSCP46=$(redis-cli -n 4 hget 'DSCP_TO_TC_MAP|AZURE' 46)  DSCP0=$(redis-cli -n 4 hget 'DSCP_TO_TC_MAP|AZURE' 0)"
echo "fields=$(redis-cli -n 4 hlen 'DSCP_TO_TC_MAP|AZURE')"
redis-cli -n 4 hgetall 'DSCP_TO_TC_MAP|AZURE' | paste - - | sort -n > /tmp/lab13_dscp_before.txt
QM=$(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_QOS_MAP:*' | while read k; do t=$(redis-cli -n 1 hget $k SAI_QOS_MAP_ATTR_TYPE); [ "$t" = "SAI_QOS_MAP_TYPE_DSCP_TO_TC" ] && echo $k; done)
echo "ASIC DSCP_TO_TC object: $QM"
redis-cli -n 1 hget "$QM" SAI_QOS_MAP_ATTR_MAP_TO_VALUE_LIST > /tmp/lab13_asic_dscp_before.txt
py_dscp() { python3 -c "
import json,sys
d=json.load(open('$1'))
for e in d['list']:
    if e['key']['dscp'] in (0,46,48): print('  dscp',e['key']['dscp'],'-> tc',e['value']['tc'])
print('  count',d['count'])"; }
echo "ASIC list (selected):"; py_dscp /tmp/lab13_asic_dscp_before.txt
echo "SWITCH QOS_DSCP_TO_TC_MAP: $(redis-cli -n 1 hget "$(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_SWITCH:*')" SAI_SWITCH_ATTR_QOS_DSCP_TO_TC_MAP)"
vtysh -c 'show ip bgp summary' | grep -E '^10\.'

echo "##### $(date -u) WRITE: hset DSCP_TO_TC_MAP|AZURE 46 6"
redis-cli -n 4 hset 'DSCP_TO_TC_MAP|AZURE' 46 6
sleep 3
echo "--- swss.rec"; grep 'DSCP_TO_TC_MAP' /var/log/swss/swss.rec | tail -2 | cut -c1-260
echo "--- sairedis.rec"; grep 'SAI_OBJECT_TYPE_QOS_MAP' /var/log/swss/sairedis.rec | tail -2 | cut -c1-220
echo "--- syslog"; grep -i 'DSCP_TO_TC_MAP' /var/log/syslog | tail -2 | cut -c1-220
redis-cli -n 1 hget "$QM" SAI_QOS_MAP_ATTR_MAP_TO_VALUE_LIST > /tmp/lab13_asic_dscp_mid.txt
echo "ASIC list after change (same oid $QM):"; py_dscp /tmp/lab13_asic_dscp_mid.txt

echo "##### $(date -u) RESTORE: hset DSCP_TO_TC_MAP|AZURE 46 5"
redis-cli -n 4 hset 'DSCP_TO_TC_MAP|AZURE' 46 5
sleep 3
grep 'SAI_OBJECT_TYPE_QOS_MAP' /var/log/swss/sairedis.rec | tail -1 | cut -c1-120
redis-cli -n 1 hget "$QM" SAI_QOS_MAP_ATTR_MAP_TO_VALUE_LIST > /tmp/lab13_asic_dscp_after.txt
echo "ASIC list after restore:"; py_dscp /tmp/lab13_asic_dscp_after.txt

echo "##### VERIFY"
redis-cli -n 4 hgetall 'DSCP_TO_TC_MAP|AZURE' | paste - - | sort -n > /tmp/lab13_dscp_after.txt
diff /tmp/lab13_dscp_before.txt /tmp/lab13_dscp_after.txt && echo "CONFIG_DB DSCP_TO_TC_MAP|AZURE identical to baseline"
python3 -c "
import json
a=json.load(open('/tmp/lab13_asic_dscp_before.txt'));b=json.load(open('/tmp/lab13_asic_dscp_after.txt'))
k=lambda d:sorted((e['key']['dscp'],e['value']['tc']) for e in d['list'])
print('ASIC map list identical to baseline:',k(a)==k(b))"
redis-cli -n 4 keys '*' | sort > /tmp/lab13_cfg_keys_after.txt
diff /tmp/lab13_cfg_keys_before.txt /tmp/lab13_cfg_keys_after.txt && echo "CONFIG_DB key set identical ($(wc -l < /tmp/lab13_cfg_keys_after.txt) keys)"
vtysh -c 'show ip bgp summary' | grep -E '^10\.'

ls -la /var/log/swss/ | head
zcat -f /var/log/swss/sairedis.rec* 2>/dev/null | grep -m3 'c|SAI_OBJECT_TYPE_ACL_TABLE:oid:0x70000000000e1' | cut -c1-300
zcat -f /var/log/swss/sairedis.rec* 2>/dev/null | grep -m3 -B2 'SAI_SWITCH_ATTR_INGRESS_ACL\|oid:0x70000000000e1' | cut -c1-250 | head -12
grep -m5 -i 'dtel\|acl' /var/log/syslog | cut -c1-200

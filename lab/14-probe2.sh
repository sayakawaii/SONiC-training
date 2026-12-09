hostname; ip -4 -br addr show eth0
which config show; config vxlan --help 2>&1 | head -20; config mac --help 2>&1 | head -12
vtysh -c 'show version' | head -2
redis-cli -n 0 keys '*VXLAN*'; redis-cli -n 4 keys 'FDB_SYNC*'
redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_SWITCH:*'
grep -i "peer mode\|P2P\|tunnel" /var/log/syslog | grep -i orchagent | head -5

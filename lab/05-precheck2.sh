echo "=== APPL LAG*"; redis-cli -n 0 keys 'LAG*'
echo "=== ASIC LAG / LAG_MEMBER"; for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_LAG*'); do echo "$k"; redis-cli -n 1 hgetall "$k"; done
echo "=== CONFIG PORTCHANNEL"; redis-cli -n 4 keys 'PORTCHANNEL*'
echo "=== sairedis.rec head"; head -5 /var/log/swss/sairedis.rec; ls -la /var/log/swss/
echo "=== sairedis boot: port create"; grep -m3 -E '\|C\|SAI_OBJECT_TYPE_PORT|\|c\|SAI_OBJECT_TYPE_PORT:' /var/log/swss/sairedis.rec | cut -c1-200
grep -c -E '\|c\|SAI_OBJECT_TYPE_PORT:' /var/log/swss/sairedis.rec
grep -m2 -E 'SAI_OBJECT_TYPE_HOSTIF' /var/log/swss/sairedis.rec | cut -c1-250
echo "=== sairedis LAG"; grep -E 'SAI_OBJECT_TYPE_LAG' /var/log/swss/sairedis.rec | head -5 | cut -c1-250
echo "=== syslog addPortBulk"; grep -E 'addPortBulk|Get [0-9]+ ports|PortConfigDone|Got PortInitDone' /var/log/syslog | head
echo "=== syslog portsyncd startup lines"; grep -E '#portsyncd' /var/log/syslog | head -8
echo "=== syslog portmgrd lines"; grep -E '#portmgrd' /var/log/syslog | head -8
echo "=== hwsku.json"; head -15 /usr/share/sonic/hwsku/hwsku.json
echo "=== platform.json head"; head -30 /usr/share/sonic/platform/platform.json
echo "=== lanemap.ini"; head -8 /usr/share/sonic/hwsku/lanemap.ini
echo "=== sai.profile"; cat /usr/share/sonic/hwsku/sai.profile
echo "=== port_config.ini wc"; wc -l /usr/share/sonic/hwsku/port_config.ini /usr/share/sonic/hwsku/port_config.ini.orig

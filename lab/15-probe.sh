echo "### $(hostname) $(date +%T) read-only"
echo "== CONFIG_DB MUX/PEER/TUNNEL"; redis-cli -n 4 keys 'MUX_*'; redis-cli -n 4 keys 'PEER_SWITCH*'; redis-cli -n 4 keys 'TUNNEL*'
echo "== DEVICE_METADATA subtype: [$(redis-cli -n 4 hget 'DEVICE_METADATA|localhost' subtype)]"
echo "== APPL/STATE MUX"; redis-cli -n 0 keys '*MUX*'; redis-cli -n 6 keys '*MUX*'
echo "== daemons"; ps aux | grep -E "linkmgrd|ycabled|tunnelmgrd|orchagent" | grep -v grep | awk '{print $11}'
ls /usr/bin | grep -iE "linkmgr|ycable" || echo "(no linkmgrd / ycabled binaries)"
echo "== MuxOrch ctor log"; grep -iE "mux" /var/log/syslog* 2>/dev/null | grep -i orchagent | head -5

echo "### $(hostname) $(date -u +%T) diag2 (read-only)"
for k in 'ROUTE_TABLE:0.0.0.0/0' 'ROUTE_TABLE:::/0' 'ROUTE_TABLE:fe80::/64'; do echo "$k => $(redis-cli -n 0 hgetall "$k" | paste -sd' ')"; done
redis-cli -n 0 keys 'ROUTE_TABLE:*' | sort
echo "-- swss.rec history for these keys"; grep -h "ROUTE_TABLE:0.0.0.0/0\|ROUTE_TABLE:::/0\|ROUTE_TABLE:fe80::/64" /var/log/swss/swss.rec* 2>/dev/null | tail -12
echo "-- asic default routes"; for k in $(redis-cli -n 1 keys '*ROUTE_ENTRY*' | grep -E '"0.0.0.0/0"|"::/0"|fe80::/'); do echo "$k"; redis-cli -n 1 hgetall "$k" | paste - -; done
vtysh -c 'show ip route 0.0.0.0/0' | head -8

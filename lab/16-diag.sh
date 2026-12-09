echo "### $(hostname) $(date -u +%T) diag (read-only)"
vtysh -c 'show segment-routing srv6 sid' 2>&1 | head
vtysh -c 'show segment-routing srv6 locator loc1 detail' 2>&1 | head -20
vtysh -c 'show ipv6 route' | grep -v "^$" | head -30
ps -eo args | grep -E "zebra|staticd|fpmsyncd" | grep -v grep
grep -i "srv6\|seg6\|static" /var/log/frr/*.log 2>/dev/null | tail -5; ls /var/log/frr 2>/dev/null
tail -n 400 /var/log/syslog | grep -i "zebra\|staticd" | grep -i "srv6\|sid\|seg6\|error" | tail -10 | cut -c1-250
vtysh -c 'show zebra dplane providers' 2>&1 | head
vtysh -c 'show fpm status' 2>&1 | head -5

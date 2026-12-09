echo "=== restore_neighbors.py key parts"; grep -n -i -E 'def main|warm|restored|NEIGH_RESTORE|check_warm|sys.exit|timeout' /usr/bin/restore_neighbors.py | head -40
echo "=== /etc/frr"; ls -la /etc/frr/
echo "=== supervisord bgpd/zebra/staticd/mgmtd blocks"; sed -n '/program:mgmtd/,/program:pathd/p' /etc/supervisor/conf.d/supervisord.conf
echo "=== orchagent block"; sed -n '/program:orchagent/,/program:coppmgrd/p' /etc/supervisor/conf.d/supervisord.conf
echo "=== start.sh"; grep -n -E 'supervisorctl start|restore|warm' /usr/bin/start.sh | head -60
echo "=== bgp SAFI capab on wire"; vtysh -c 'show bgp neighbors 10.0.1.6' | grep -i -A6 'Graceful Restart Capability'

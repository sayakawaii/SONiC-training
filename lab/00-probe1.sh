echo "=== date"; date -u
echo "=== hostname"; hostname
echo "=== sonic_version.yml"; cat /etc/sonic/sonic_version.yml
echo "=== uname"; uname -a
echo "=== os-release"; head -3 /etc/os-release
echo "=== which docker/systemctl/supervisorctl"; which docker systemctl supervisorctl 2>&1
echo "=== pid1"; ps -o pid,comm,args -p 1
echo "=== ps -ef"; ps -ef
echo "=== supervisorctl status"; supervisorctl status 2>&1
echo "=== ls /etc/supervisor/conf.d"; ls /etc/supervisor/conf.d 2>&1
echo "=== database_config.json"; cat /var/run/redis/sonic-db/database_config.json 2>&1
echo "=== dbsize"; for n in 0 1 2 3 4 5 6 7 14 15; do echo -n "db $n: "; redis-cli -n $n dbsize; done
echo "=== info keyspace"; redis-cli info keyspace

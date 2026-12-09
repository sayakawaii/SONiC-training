echo "### $(hostname) $(date +%T)"
echo "cfg_keys $(redis-cli -n 4 --scan | sort | md5sum | cut -c1-12) n=$(redis-cli -n 4 dbsize)"
echo "cfg_dump $(for k in $(redis-cli -n 4 --scan | sort); do echo $k; redis-cli -n 4 hgetall "$k" | paste - - | sort; done | md5sum | cut -c1-12)"
echo "appl_n $(redis-cli -n 0 dbsize)  asic_n $(redis-cli -n 1 dbsize)  state_n $(redis-cli -n 6 dbsize)"
echo "frr_run $(vtysh -c 'show running-config' | grep -v '^Building\|^Current' | md5sum | cut -c1-12)"
echo "links $(ip -br link | awk '{print $1}' | sort | md5sum | cut -c1-12) n=$(ip -br link | wc -l)"
redis-cli -n 1 --scan --pattern 'ASIC_STATE:*' | cut -d: -f2 | sort | uniq -c | tr '\n' ' '; echo
vtysh -c 'show ip bgp summary' | grep -E '^10\.|^172\.'

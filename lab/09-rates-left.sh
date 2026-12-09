redis-cli -n 2 keys "RATES*"; redis-cli -n 2 hgetall "$(redis-cli -n 2 keys "RATES*" | head -1)"

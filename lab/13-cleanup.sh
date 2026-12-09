rm -f /tmp/lab13_* /tmp/lab13p_*; ls /tmp | grep -c lab13 || true
vtysh -c "show ip bgp summary" | grep -E "^10\."

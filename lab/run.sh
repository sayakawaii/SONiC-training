#!/bin/bash
# usage: ./run.sh <script> <outfile>
cat snap.sh "$1" | ssh -o ConnectTimeout=8 mingheh@10.182.99.19 'cd /home/mingheh/sonic-fabric-lab && vm/vmctl ssh docker exec -i clab-fabric-leaf2 bash -s' 2>&1 | grep -v -i "post-quantum\|vulnerable\|upgrade\|openssh.com" > "$2"

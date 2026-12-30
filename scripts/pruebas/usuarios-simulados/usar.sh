#!/bin/bash
# usar.sh <persona> <accion> [dato]
case $1 in cajera) P=9101;; mayor) P=9102;; tecnico) P=9103;; vendedor) P=9104;; esac
curl -s -m 60 --data-binary "${3:-}" http://127.0.0.1:$P/$2

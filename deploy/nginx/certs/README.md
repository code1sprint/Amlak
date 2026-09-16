# TLS certificates for Nginx
#
# Required files (mounted read-only into the nginx container):
#   fullchain.pem
#   privkey.pem
#
# Bootstrap (dev / first boot only):
#   ./deploy/nginx/generate-self-signed.sh
#
# Production: install Let's Encrypt certificates (see docs/DEPLOYMENT.md).
# Never commit real private keys.

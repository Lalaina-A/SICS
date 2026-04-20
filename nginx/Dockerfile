FROM nginx:stable-alpine

# Install openssl for generating self-signed certificates
RUN apk add --no-cache openssl

# Create directory for SSL certificates
RUN mkdir -p /etc/nginx/certs

# Generate self-signed certificate and key for development
RUN openssl req -x509 -newkey rsa:4096 -keyout /etc/nginx/certs/key.pem -out /etc/nginx/certs/cert.pem \
    -days 365 -nodes -subj "/CN=*.nip.io"

# Copy nginx configuration
COPY ./default.conf /etc/nginx/conf.d/default.conf

# Expose ports
EXPOSE 80 443

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

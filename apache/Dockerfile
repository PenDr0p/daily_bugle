FROM httpd:2.4

# Copy the proxy configuration
COPY httpd-proxy.conf /usr/local/apache2/conf/httpd-proxy.conf

# Include the proxy config in the main httpd.conf
RUN echo "Include conf/httpd-proxy.conf" >> /usr/local/apache2/conf/httpd.conf

# Enable required modules
RUN sed -i \
    -e 's/^#\(LoadModule .*mod_proxy.so\)/\1/' \
    -e 's/^#\(LoadModule .*mod_proxy_http.so\)/\1/' \
    /usr/local/apache2/conf/httpd.conf

EXPOSE 80

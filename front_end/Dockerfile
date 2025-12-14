FROM httpd:latest

# Copy your frontend files to Apache's document root
COPY . /usr/local/apache2/htdocs/

# Change the port Apache listens on to avoid conflict with apache-proxy
RUN sed -i 's/Listen 80/Listen 8080/g' /usr/local/apache2/conf/httpd.conf

EXPOSE 8080

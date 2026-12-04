FROM ubuntu:24.04

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
    ca-certificates \
    jq \
    libstdc++6 \
    libatomic1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /srv/ragemp


COPY linux_x64.tar.gz /tmp/ragemp.tar.gz
RUN tar -xzf /tmp/ragemp.tar.gz --strip-components=1 -C /srv/ragemp \
    && rm /tmp/ragemp.tar.gz \
    && chmod +x ragemp-server

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh \
    && chown -R ubuntu:ubuntu /srv/ragemp

EXPOSE 22005/udp
EXPOSE 22005/tcp
EXPOSE 22006/tcp

USER ubuntu

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
FROM ubuntu:24.04

# Runtime libraries for the server (libstdc++6, libatomic1) and jq for the
# entrypoint that patches conf.json.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
    ca-certificates \
    jq \
    libstdc++6 \
    libatomic1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /srv/ragemp

# The RAGE:MP Linux server archive is not downloaded here, because the rage.mp
# CDN blocks scripted downloads. Download linux_x64.tar.gz from rage.mp in a
# browser and put it next to this Dockerfile (docker/server/linux_x64.tar.gz).
# The archive has a single top folder, ragemp-srv/. --strip-components=1 puts
# its content straight into /srv/ragemp.
COPY linux_x64.tar.gz /tmp/ragemp.tar.gz
RUN tar -xzf /tmp/ragemp.tar.gz --strip-components=1 -C /srv/ragemp \
    && rm /tmp/ragemp.tar.gz \
    && chmod +x ragemp-server

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh \
    && chown -R ubuntu:ubuntu /srv/ragemp

# Optional settings written into conf.json at every start.
# RAGEMP_BIND defaults to 0.0.0.0 in the entrypoint. The other three are
# applied only when you set them.
#   RAGEMP_PORT, RAGEMP_NAME, RAGEMP_MAX_PLAYERS

# The game port and the next one (port + 1), which serves client_packages.
# If you change RAGEMP_PORT, publish the new ports yourself.
EXPOSE 22005/udp
EXPOSE 22005/tcp
EXPOSE 22006/tcp

USER ubuntu

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
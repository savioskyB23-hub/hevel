FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    nodejs wget unzip ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Remplacez l'adresse ci-dessous par le lien copié à l'étape précédente
RUN wget -O /tmp/audiveris.deb "Audiveris-5.6.1-ubuntu24.04-x86_64.deb" \
    && apt-get update && apt-get install -y /tmp/audiveris.deb \
    && rm -rf /tmp/audiveris.deb /var/lib/apt/lists/*

WORKDIR /app
COPY package.json server.js ./

ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]

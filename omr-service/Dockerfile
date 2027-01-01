FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    nodejs wget unzip ca-certificates openjdk-21-jre-headless \
    && rm -rf /var/lib/apt/lists/*

RUN wget -O /tmp/audiveris.deb "https://github.com/Audiveris/audiveris/releases/download/5.6.1/Audiveris-5.6.1-ubuntu24.04-x86_64.deb" \
    && (dpkg -i /tmp/audiveris.deb || apt-get install -f -y) \
    && rm -f /tmp/audiveris.deb

WORKDIR /app
COPY package.json server.js ./

ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]

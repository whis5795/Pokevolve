FROM node:22-bookworm-slim AS runtime
FROM python:3.12-slim-bookworm
COPY --from=runtime /usr/local/bin/node /usr/local/bin/node
RUN node --version && mkdir /data && chown 1000:1000 /data
WORKDIR /app
COPY --chmod=644 server.py arena.py *.js *.css index.html manifest.webmanifest icon*.png icon.svg version.json ./
ENV POKEVOLVE_DATA=/data PORT=8090
USER 1000:1000
EXPOSE 8090
CMD ["python3","-B","server.py"]

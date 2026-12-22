FROM node:24-bookworm-slim AS node
FROM rajol-hermes
USER root
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules/ /usr/local/lib/node_modules/
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
WORKDIR /opt/hermes
RUN pnpm_version="$(node -p "require('./pm/lock.json').packages.pnpm.version")" \
 && npm install -g "pnpm@${pnpm_version}" \
 && CI=1 python -m hermes_cli.main webapp --build-only
ENV HOME=/state HERMES_HOME=/state HERMES_WEBAPP_DIST=/opt/hermes/apps/desktop/dist-webapp
USER 1000:1000
WORKDIR /state
ENTRYPOINT ["python", "-m", "hermes_cli.main"]
CMD ["gateway", "run", "--no-supervise"]

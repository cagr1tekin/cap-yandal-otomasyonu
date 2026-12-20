# ÇAP / YDP Takip Sistemi — Docker imajları (README "Docker ile çalıştırma").
# Tek Dockerfile, iki hedef:
#   docker build --target api -t cap-takip-api .
#   docker build --target web -t cap-takip-web .
# Ya da hepsi birlikte: docker compose up --build

# ---------- Ortak taban: Node 22 + pnpm (corepack) + Prisma'nın istediği OpenSSL ----------
FROM node:22-bookworm-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

# ---------- Derleme: bağımlılıklar, Prisma istemcisi, paketler, API ve web ----------
FROM base AS build
# Önce yalnız paket tanımları: kaynak kod değişince bağımlılık katmanı önbellekten gelir.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/rules/package.json packages/rules/
COPY packages/seed-data/package.json packages/seed-data/
COPY e2e/package.json e2e/
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm --filter @cap/api exec prisma generate
# Web, Docker'da tek başına çalışan (standalone) çıktı üretir; Vercel yayını bu değişkeni görmez.
# public klasörü boş olduğundan depoda ve ZIP'te bulunmaz; web imajına kopyalanabilmesi için oluşturulur.
RUN mkdir -p apps/web/public && NEXT_OUTPUT=standalone pnpm turbo run build --filter=@cap/api --filter=@cap/web

# ---------- API imajı ----------
FROM base AS api
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4000 \
    UPLOAD_DIR=/app/apps/api/data/belgeler
COPY --from=build /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/apps/api ./apps/api
COPY docker/api-entrypoint.sh /usr/local/bin/api-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/api-entrypoint.sh \
  && chmod +x /usr/local/bin/api-entrypoint.sh \
  && mkdir -p /app/apps/api/data/belgeler \
  && chown -R node:node /app/apps/api/data
USER node
WORKDIR /app/apps/api
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:4000/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["api-entrypoint.sh"]

# ---------- Web imajı (Next.js standalone) ----------
FROM node:22-bookworm-slim AS web
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:3000/giris').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "apps/web/server.js"]

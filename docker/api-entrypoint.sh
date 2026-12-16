#!/bin/sh
# API kapsayıcısının açılışı:
#   1) veritabanı göçleri uygulanır (uygulanmış göç atlanır),
#   2) veritabanı boşsa (hiç kullanıcı yoksa) sentetik deneme verisi bir kez yüklenir,
#   3) API başlar.
# SEED_ON_EMPTY=false verilirse 2. adım atlanır.
set -e
cd /app/apps/api

echo "[api] Veritabanı göçleri uygulanıyor"
./node_modules/.bin/prisma migrate deploy

if [ "${SEED_ON_EMPTY:-true}" = "true" ]; then
  users=$(node -e "const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.user.count().then(c=>{console.log(c);return p.\$disconnect()}).catch(e=>{console.error(e.message);process.exit(1)})")
  if [ "$users" = "0" ]; then
    echo "[api] Veritabanı boş: sentetik deneme verisi yükleniyor"
    ./node_modules/.bin/tsx prisma/seed.ts
  else
    echo "[api] Veritabanında $users kullanıcı var: deneme verisi yüklenmedi"
  fi
fi

echo "[api] API başlıyor"
exec node dist/main.js

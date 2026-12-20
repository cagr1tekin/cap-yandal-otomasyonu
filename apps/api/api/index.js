// Vercel giriş noktası: derlenmiş Nest uygulaması tek sunucusuz fonksiyon olarak çalışır (docs/YAYINLAMA.md).
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { Logger } = require('nestjs-pino');
const { AppModule } = require('../dist/app.module');
const { loadConfig } = require('../dist/config');
const { configureApp } = require('../dist/setup');

let ready;
async function start() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app, loadConfig());
  await app.init();
  return app.getHttpAdapter().getInstance();
}

module.exports = async (req, res) => {
  // Açılış başarısızsa sonraki istek yeniden dener.
  ready ??= start().catch((e) => {
    ready = undefined;
    throw e;
  });
  (await ready)(req, res);
};

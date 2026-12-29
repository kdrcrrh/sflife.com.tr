# sflife.com.tr

SFLife (Simply Fine Life) kişisel site. Cloudflare Workers üzerinde yayınlanır.

- `public/`: sitenin tamamı (derleme yok, dosyalar olduğu gibi yayınlanır)
- `src/index.js`: `/crrhdoc/` belge uygulamasını (CRRH-DOC) sunar, kök adreste `public/site/` sayfalarını sunar.
- `android/`: CRRH-DOC Android uygulaması. Ayrıntı: `CLAUDE.md`
- `cloudflare.config.ts`: Cloudflare ayarları, `wrangler.config.ts`: yayınlanan klasör

Yerelde denemek: `npm install`, sonra `npm run dev`

Yayın: `main` dalına her push, Cloudflare Workers Builds ile otomatik yayınlanır.

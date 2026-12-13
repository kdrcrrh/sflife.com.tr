# sflife.com.tr

SFLife Okul Dünyası ana sayfası. Cloudflare Workers üzerinde yayınlanır.

- `public/`: sitenin tamamı (derleme yok, dosyalar olduğu gibi yayınlanır)
- `src/index.js`: yalnız `/cht` adresi. Cerrah Hoca Takipte'yi [kdrcrrh/cht](https://github.com/kdrcrrh/cht) deposundan sunar; orada yapılan güncelleme burada da görünür.
- `cloudflare.config.ts`: Cloudflare ayarları, `wrangler.config.ts`: yayınlanan klasör

Yerelde denemek: `npm install`, sonra `npm run dev`

Yayın: `main` dalına her push, Cloudflare Workers Builds ile otomatik yayınlanır.

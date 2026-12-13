import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "sflife",
		compatibilityDate: "2026-12-13",
		entrypoint: "src/index.js",
		workersDev: true,
		domains: ["sflife.com.tr", "www.sflife.com.tr"],
		observability: {
			enabled: true,
			traces: {
				enabled: true,
			},
		},
		// public/ klasörü olduğu gibi yayınlanır. Yalnız /cht istekleri src/index.js'e gider.
		assets: {
			notFoundHandling: "404-page",
			runWorkerFirst: [
				"/cht",
				"/cht/*",
			],
		},
		env: {
			ASSETS: bindings.assets(),
		},
	},
});

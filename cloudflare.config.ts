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
		// Bütün istekler src/index.js'e gider: scafl.com.tr'ye yönlendirilir.
		assets: {
			notFoundHandling: "404-page",
			runWorkerFirst: true,
		},
		env: {
			ASSETS: bindings.assets(),
		},
	},
});

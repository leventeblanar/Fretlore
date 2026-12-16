import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { writeFile } from 'node:fs/promises';
import { format, resolveConfig } from 'prettier';
import type { Plugin } from 'vite';

const VARIANTS_FILE = new URL('./src/lib/data/arpeggio-variants.json', import.meta.url);

/**
 * Dev server only: the arpeggio variant editor saves here (PUT, the whole list as JSON),
 * straight into src/lib/data/arpeggio-variants.json, formatted like the rest of the repo.
 * Commit the file to publish the variants. The production build has no such endpoint.
 */
function arpeggioVariantsEditor(): Plugin {
	return {
		name: 'fretnoesis-arpeggio-variants-editor',
		apply: 'serve',
		// The page already holds the list it just saved: a hot update would only remount it and
		// lose its state. After editing the file by hand, reload the page.
		hotUpdate({ file }) {
			if (file === VARIANTS_FILE.pathname) return [];
		},
		configureServer(server) {
			server.middlewares.use('/__fretnoesis/arpeggio-variants', (req, res) => {
				if (req.method !== 'PUT') {
					res.statusCode = 405;
					res.end();
					return;
				}
				let body = '';
				req.on('data', (chunk: Buffer) => (body += chunk.toString()));
				req.on('end', () => {
					void (async () => {
						try {
							const data: unknown = JSON.parse(body);
							if (!Array.isArray(data)) throw new Error('expected an array');
							const path = VARIANTS_FILE.pathname;
							const options = (await resolveConfig(path)) ?? {};
							await writeFile(
								VARIANTS_FILE,
								await format(JSON.stringify(data), { ...options, filepath: path })
							);
							res.statusCode = 204;
						} catch (e) {
							res.statusCode = 400;
							res.write(e instanceof Error ? e.message : 'bad request');
						}
						res.end();
					})();
				});
			});
		}
	};
}

export default defineConfig({
	plugins: [
		arpeggioVariantsEditor(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Fully static build, no server. The fallback serves unknown URLs client-side.
			adapter: adapter({ fallback: '404.html' })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});

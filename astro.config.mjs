// @ts-check
import { SITE } from '@computer-science-practice/toolkit/project';
import { defineConfig } from 'astro/config';

export default defineConfig({
	site: SITE,
	base: '/itinerarios',
	trailingSlash: 'always',
});

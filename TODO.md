# Release checklist

- [ ] Review the beta in independent React applications, including SSR, static sites and Shadow DOM. Document migration decisions before approving 0.0.1.
- [ ] Recheck the three moderate css-what advisories in the Astro → SVGO build chain with `bun audit`. SVGO 4.1.0 requests major 7. Move to a compatible release using 8.1.0 or later and rerun the Pages build. Keep untrusted SVGs out of the site build.
- [ ] Review third-party palette provenance, bundled notices and the package archive before distribution.
- [ ] Consider npm publishing only after separate approval. Verify package ownership, provenance, trusted publishing, dist-tags and a rollback plan. Keep registry credentials out of this repository.

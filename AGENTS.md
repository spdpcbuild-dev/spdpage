# Rules for work on SPDpage

- Work on `dev`. Change `main` only with the owner's consent. No force push.
- Never commit secrets, private addresses or real configuration files.
- Show a mockup before changing the interface. Check every interface change at 360, 390, 768, 1024, 1440, 1920 and 2560 px.
- Existing Homepage YAML files must keep working.
- Put new features in their own files and folders, so new Homepage releases stay easy to merge.
- API keys stay on the server and are never sent to the browser.
- Keep `LICENSE`, and record notable changes with their date in `NOTICE.md`.
- Do not open pull requests in the original Homepage repository; it does not accept mostly AI-written changes.
- Before a commit run `pnpm lint`, `pnpm test` and `pnpm build`.

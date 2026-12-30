# Security

Found a hole in the site or in a component? Please don't open a public issue. Use [Report a vulnerability](https://github.com/prathameshxd/Mottl/security/advisories/new), which only the maintainer can read. Say what you found and how to repeat it.

## How the site is kept safe

- It is a set of static files. There is no server of ours, no database, no accounts and no cookies. Visits and copied prompts are counted with Umami, without names or cookies.
- A content policy in the page lets it load its own files, the visitor counter from Umami, and nothing else (`policy` in `site/vite.config.ts`).
- Fonts come from the site itself, so no other company sees who visits.
- The deploy builds with read-only access. Only a second job, which runs no outside code, can publish.
- Components from other people are treated as unknown code. Their pull requests run with read-only access and no secrets, a checker reads them first, the preview can't reach the network, and nothing goes live until the maintainer has read it and merged it.
- Actions are pinned to an exact commit, npm install scripts are off, and every pull request is checked for known holes and for packages with a wrong signature.

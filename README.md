# DFS-rise

**DFS** is a JavaScript-first, TypeScript-compatible toolkit for building messaging applications.

Project home: [reddragonrsa.com](https://reddragonrsa.com)

## Packages

| Package | Purpose |
| --- | --- |
| `@dfs/core` | Platform-neutral adapter lifecycle, normalized events, and messaging interface |
| `@dfs/baileys` | Adapter that wraps an existing Baileys socket |

## Requirements

- Node.js 18 or newer
- npm 9 or newer

## Development

```bash
npm install
npm test
npm run check
```

## Architecture

- The core remains independent of messaging providers.
- The Baileys adapter wraps a socket created by the host application.
- Authentication, session storage, pairing codes, and socket creation remain the host application's responsibility.
- Stopping the adapter does not close the socket unless ownership is explicitly enabled.
- Telegram support and cross-platform bridging will be separate packages, not part of the WhatsApp core.

## Status

This is the initial foundation. Tests use mock sockets and Node's built-in test runner. A live WhatsApp connection has not yet been tested.

## License

MIT. See [LICENSE](./LICENSE).

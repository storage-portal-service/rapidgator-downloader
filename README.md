# Rapidgator downloader (API examples)

Small **Node.js** scripts that show how to resolve **premium** file-host links and obtain a direct download URL using the **Storage Portal** HTTP JSON API. The same flow works for **Rapidgator** and many other hosts (Keep2share, NitroFlare, Turbobit, Fileboom, UploadGig, Tezfiles, and others supported by the service).

Official API reference: [Download client API](https://www.storage-portal.com/docs/download-client-api)

## Prerequisites

- Node.js 18+
- An API key from your account (**Profile → API access** on [storage-portal.com](https://www.storage-portal.com))

## Setup

```bash
cp .env.example .env
# Edit .env and set STORAGE_PORTAL_API_KEY
npm install
```

## Examples

| Script | What it does |
|--------|----------------|
| `npm run account` | Traffic / quota (`GET /account`) |
| `npm run hosts` | Supported hosts, grouped by platform (`GET /hosts/grouped`) |
| `npm run unrestrict -- 'https://…'` | Submit a URL, poll until ready, print direct link |

Example:

```bash
npm run unrestrict -- 'https://rapidgator.net/file/xxxxx/your-file.mkv'
```

## API basics

- **Base URL:** your portal host (default in `.env.example` is `https://www.storage-portal.com`)
- **Prefix:** `/api/external/v1`
- **Auth:** `Authorization: Bearer <api_key>` or `X-Api-Key: <api_key>`

After `POST /unrestrict`, if `download_ready` is `false`, poll `GET /link/{linkId}` every `poll_after_seconds` until `download_ready` is `true`, then download from `link`. See the [docs](https://www.storage-portal.com/docs/download-client-api) for error codes and host limits.

## License

MIT

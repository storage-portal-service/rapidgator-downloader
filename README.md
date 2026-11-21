# Rapidgator downloader (API examples)

Node.js examples for resolving Rapidgator and other supported file-host links through the Storage Portal Download Client API. The transfer commands print a direct HTTPS link once the file is ready.

## Setup

You need Node.js 18+, a Storage Portal account, and personal API access. By default Storage Portal permits JDownloader only. Open a support ticket to request personal access for these scripts, and create an API key under **Profile → API access**. [Official Download Client API documentation](https://www.storage-portal.com/docs/download-client-api)

```bash
cp .env.example .env
npm ci
```

Set `STORAGE_PORTAL_API_KEY` in `.env` or your environment. Set `STORAGE_PORTAL_BASE_URL` if you use a different portal origin. Requests use `Authorization: Bearer <api_key>` and JSON under `/api/external/v1`.

## Commands

| Command | API call | Result |
| --- | --- | --- |
| `npm run account` | `GET /account` | Account type and traffic quota in bytes |
| `npm run hosts` | `GET /hosts/grouped` | Supported platforms, alternate domains, download limits and traffic |
| `npm run hosts -- --flat` | `GET /hosts` | One entry per hostname |
| `npm run unrestrict -- '<file-url>'` | `POST /unrestrict`, then `GET /link/{linkId}` as needed | Submit a file and print its direct link when ready |
| `npm run link -- '<linkId>'` | `GET /link/{linkId}` | Continue waiting for an existing transfer |

```bash
npm run unrestrict -- 'https://rapidgator.net/file/xxxxx/your-file.mkv'
```

When you know the file password, you can supply it through `STORAGE_PORTAL_FILE_PASSWORD`. In a terminal, the CLI prompts without echoing input if the API reports a missing or incorrect file password (109 or 110). For unattended use, inject the password through the environment. The client sends it in the JSON body.

The client retries submission for account quota, rate and concurrency limits, maintenance, and a temporary shortage in the server traffic pool (52, 54, 55, 56, 105, 107). It honors `retry_in_seconds` and caps resubmissions at three, including password corrections. Transport timeouts and invalid responses stop the command because the server may already have accepted the submission.

A new link can consume account traffic. Once a submission returns a `linkId`, keep it from stderr and use `npm run link` to continue after an interruption. Polling follows `poll_after_seconds`, stops if the remote transfer fails, and pauses after 600 polls per invocation. Once the command prints the direct HTTPS URL, use it in your downloader and respect the returned `maxchunks` and `resumable` settings.

The account and host commands make a single request. For a long-running integration, refresh account and host data using the account response's `login_check_interval` in milliseconds.

## License

MIT

# Local transport test results

Tested with Wrangler 4.177.0 local runtime and Node.js 24.24.0. The browser transport adapter round-trip and four unit tests passed.

The local WebSocket exercise sent one answer per player in a burst and returned individual acknowledgments. The generator and server ran on the same machine.

| Rooms × players | Joined | Acknowledged | p50 | p95 | p99 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 × 200 | 200 | 200 | 503 ms | 773 ms | 796 ms |
| 10 × 200 | 2,000 | 2,000 | 2,232 ms | 3,055 ms | 3,145 ms |

These are local transport measurements. The exercise does not run the actual quiz UI, host scoring, Supabase, or Cloudflare's deployed infrastructure. It does not establish free-tier usage or production latency. The 2,000-player result is above the earlier 0.1–0.5 second acknowledgment target and needs further measurement on the deployed service.

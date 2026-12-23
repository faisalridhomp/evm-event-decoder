# evm-event-decoder

Decode ERC-20 `Transfer` / `Approval` event logs from raw `topics` +
`data`, exactly as `eth_getLogs` returns them. **Zero dependencies**,
Node.js >= 18.

Both events are two indexed addresses (topics 1-2) and one `uint256`
in data, so no ABI library is needed — just topic0 matching, address
unpadding, and a BigInt for the value (unlimited approvals are
2^256-1; a float would mangle them).

## Usage

```console
$ node src/cli.js '{"topics":["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef","0x00000000000000000000000099de5409dda9aea2b464bf0a4ae7265365725302","0x000000000000000000000000f627d51b84525ab64809fbeecedeff05da4217bd"],"data":"0x0000000000000000000000000000000000000000000000000000000000251f3e"}'
{"event":"Transfer","from":"0x99de5409dda9aea2b464bf0a4ae7265365725302","to":"0xf627d51b84525ab64809fbeecedeff05da4217bd","value":"2432830"}
```

That log is real: a USDT transfer on Ethereum mainnet
(tx `0x8a79e9e32ee09368c030421026f0c80c72564f986cb9c699ca4c60a5d60890f7`,
block 26689859), 2,432,830 raw units = 2.43283 USDT at 6 decimals.

`--file log.json` and stdin (`-`) are also accepted; a JSON array of
logs decodes one per line.

As a library:

```js
import { decodeLog } from "./src/index.js";

decodeLog(log);
// { event: "Transfer", from: "0x99de…5302", to: "0xf627…17bd", value: 2432830n }
```

## Test

```console
$ npm test        # node --test, 4 tests
```

Fixtures are real mainnet logs captured via `eth_getLogs` on the USDT
contract, including an unlimited `Approval` (value = 2^256-1, checked
digit-for-digit).

## Limitations

- Only ERC-20 `Transfer` and `Approval`. Anything else throws —
  including the ERC-721 `Transfer` shape (same topic0, 4 topics),
  which is called out explicitly instead of being mis-decoded.
- Addresses come back lowercase (no EIP-55 checksum casing).
- Value is raw base units; applying token decimals is the caller's job.

## License

MIT

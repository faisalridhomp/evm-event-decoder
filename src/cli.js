#!/usr/bin/env node
// Usage:
//   node src/cli.js '<log-json>'        one eth_getLogs log object
//   node src/cli.js --file log.json     (array of logs works too)
//   cat log.json | node src/cli.js -    stdin
import { readFileSync } from "node:fs";
import { decodeLogToJson } from "./index.js";

const arg = process.argv[2];
if (!arg || arg === "--help" || arg === "-h") {
  console.error("usage: evm-event-decoder '<log-json>' | --file <path> | -");
  console.error('example: evm-event-decoder \'{"topics":["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef","0x00000000000000000000000099de5409dda9aea2b464bf0a4ae7265365725302","0x000000000000000000000000f627d51b84525ab64809fbeecedeff05da4217bd"],"data":"0x0000000000000000000000000000000000000000000000000000000000251f3e"}\'');
  process.exit(arg ? 0 : 1);
}

let raw;
if (arg === "--file") raw = readFileSync(process.argv[3], "utf8");
else if (arg === "-") raw = readFileSync(0, "utf8");
else raw = arg;

try {
  const parsed = JSON.parse(raw);
  const logs = Array.isArray(parsed) ? parsed : [parsed];
  for (const log of logs) console.log(JSON.stringify(decodeLogToJson(log)));
} catch (err) {
  console.error(`error: ${err.message}`);
  process.exit(1);
}

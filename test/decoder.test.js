import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeLog, decodeLogToJson } from "../src/index.js";

// Real logs captured from Ethereum mainnet via eth_getLogs on the USDT
// contract (0xdac17f958d2ee523a2206206994597c13d831ec7), 2026-12-23.
const realTransfer = {
  address: "0xdac17f958d2ee523a2206206994597c13d831ec7",
  topics: [
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
    "0x00000000000000000000000099de5409dda9aea2b464bf0a4ae7265365725302",
    "0x000000000000000000000000f627d51b84525ab64809fbeecedeff05da4217bd",
  ],
  data: "0x0000000000000000000000000000000000000000000000000000000000251f3e",
  blockNumber: "0x1974142",
  transactionHash: "0x8a79e9e32ee09368c030421026f0c80c72564f986cb9c699ca4c60a5d60890f7",
  logIndex: "0x10",
};

const realApproval = {
  address: "0xdac17f958d2ee523a2206206994597c13d831ec7",
  topics: [
    "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925",
    "0x00000000000000000000000005dc31b54b004a2b285f0ffedee414c826285c48",
    "0x000000000000000000000000a26148ae51fa8e787df319c04137602cc018b521",
  ],
  // Unlimited approval: 2^256 - 1. Only BigInt survives this.
  data: "0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff",
  blockNumber: "0x197412f",
  transactionHash: "0xf72a53ba87e5049fff0784eac9621a344c6c03bd306fbea9eba06d5d19ca5815",
  logIndex: "0x197",
};

test("decodes a real mainnet USDT Transfer log", () => {
  const decoded = decodeLog(realTransfer);
  assert.equal(decoded.event, "Transfer");
  assert.equal(decoded.from, "0x99de5409dda9aea2b464bf0a4ae7265365725302");
  assert.equal(decoded.to, "0xf627d51b84525ab64809fbeecedeff05da4217bd");
  assert.equal(decoded.value, 0x251f3en); // 2,432,830 raw = 2.43283 USDT (6 decimals)
  assert.equal(decoded.value, 2432830n);
});

test("decodes a real unlimited Approval without precision loss", () => {
  const decoded = decodeLog(realApproval);
  assert.equal(decoded.event, "Approval");
  assert.equal(decoded.owner, "0x05dc31b54b004a2b285f0ffedee414c826285c48");
  assert.equal(decoded.spender, "0xa26148ae51fa8e787df319c04137602cc018b521");
  assert.equal(decoded.value, 2n ** 256n - 1n);
  assert.equal(
    decodeLogToJson(realApproval).value,
    "115792089237316195423570985008687907853269984665640564039457584007913129639935",
  );
});

test("rejects unknown events and the ERC-721 Transfer shape", () => {
  assert.throws(
    () => decodeLog({ topics: ["0x" + "00".repeat(32)], data: "0x" }),
    /unknown event topic0/,
  );
  // ERC-721 Transfer: same topic0, tokenId as 4th topic, empty data.
  assert.throws(
    () =>
      decodeLog({
        topics: [...realTransfer.topics, "0x" + "00".repeat(31) + "01"],
        data: "0x",
      }),
    /ERC-721/,
  );
});

test("rejects malformed topics/data instead of guessing", () => {
  assert.throws(() => decodeLog({ topics: [], data: "0x" }), TypeError);
  assert.throws(
    () => decodeLog({ topics: realTransfer.topics, data: "0x1234" }),
    /32-byte uint256/,
  );
  const badPadding = {
    topics: [
      realTransfer.topics[0],
      "0xff000000000000000000000099de5409dda9aea2b464bf0a4ae7265365725302",
      realTransfer.topics[2],
    ],
    data: realTransfer.data,
  };
  assert.throws(() => decodeLog(badPadding), /non-zero address padding/);
});

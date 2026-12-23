// Decode ERC-20 Transfer / Approval event logs from raw topics + data,
// exactly as eth_getLogs returns them. No ABI library: both events are
// two indexed addresses (topics 1-2) and one uint256 in data.

export const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
export const APPROVAL_TOPIC =
  "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925";

const EVENTS = {
  [TRANSFER_TOPIC]: { name: "Transfer", fields: ["from", "to"] },
  [APPROVAL_TOPIC]: { name: "Approval", fields: ["owner", "spender"] },
};

function hexBytes(value, what) {
  if (typeof value !== "string" || !/^0x(?:[0-9a-fA-F]{2})*$/.test(value)) {
    throw new TypeError(`${what} must be 0x-prefixed even-length hex, got ${JSON.stringify(value)}`);
  }
  return value.slice(2).toLowerCase();
}

function addressFromTopic(topic, what) {
  const hex = hexBytes(topic, what);
  if (hex.length !== 64) {
    throw new RangeError(`${what} must be a 32-byte topic, got ${hex.length / 2} bytes`);
  }
  // Indexed address = 12 zero bytes of padding + 20 address bytes.
  // Non-zero padding means this topic is not a plain address; say so.
  if (!hex.startsWith("000000000000000000000000")) {
    throw new RangeError(`${what} has non-zero address padding: ${topic}`);
  }
  return "0x" + hex.slice(24);
}

/**
 * Decode one log: { topics: [topic0, topic1, topic2], data: "0x…32 bytes" }.
 * Returns { event, from/to | owner/spender, value: BigInt }.
 * Throws on unknown topic0, wrong topic count, or malformed data —
 * ERC-721 Transfer has the same topic0 but a 4th topic (tokenId), and
 * must not be silently decoded as an ERC-20 transfer.
 */
export function decodeLog(log) {
  if (!log || !Array.isArray(log.topics) || log.topics.length === 0) {
    throw new TypeError("log.topics must be a non-empty array");
  }
  const topic0 = "0x" + hexBytes(log.topics[0], "topics[0]");
  const spec = EVENTS[topic0];
  if (!spec) {
    throw new RangeError(`unknown event topic0 ${topic0} (only ERC-20 Transfer/Approval)`);
  }
  if (log.topics.length !== 3) {
    throw new RangeError(
      `${spec.name} expects 3 topics, got ${log.topics.length}` +
        (spec.name === "Transfer" && log.topics.length === 4
          ? " — 4 topics is the ERC-721 Transfer shape, not ERC-20"
          : ""),
    );
  }
  const data = hexBytes(log.data ?? "0x", "data");
  if (data.length !== 64) {
    throw new RangeError(`data must be one 32-byte uint256, got ${data.length / 2} bytes`);
  }
  const [a, b] = spec.fields;
  return {
    event: spec.name,
    [a]: addressFromTopic(log.topics[1], "topics[1]"),
    [b]: addressFromTopic(log.topics[2], "topics[2]"),
    value: BigInt("0x" + data),
  };
}

/** JSON-safe form: BigInt value as a decimal string. */
export function decodeLogToJson(log) {
  const decoded = decodeLog(log);
  return { ...decoded, value: decoded.value.toString() };
}

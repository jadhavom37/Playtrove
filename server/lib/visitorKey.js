const { isIPv6 } = require("node:net");

/**
 * What the limits count a visitor by. One IPv6 connection comes with billions of
 * addresses, so those are counted by network (the first half of the address).
 */
function visitorKey(ip) {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip || "");
  if (v4) {
    return v4[1];
  }
  const address = String(ip).split("%")[0];
  if (!isIPv6(address)) {
    return address;
  }
  const [start, end] = address.toLowerCase().split("::");
  const groups = start ? start.split(":") : [];
  if (end !== undefined) {
    // "::" stands for as many zeros as it takes to reach eight groups.
    const rest = end ? end.split(":") : [];
    const restLength = rest.length + (end.includes(".") ? 1 : 0);
    groups.push(...Array(Math.max(0, 8 - groups.length - restLength)).fill("0"), ...rest);
  }
  return `${groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":")}::/64`;
}

module.exports = { visitorKey };

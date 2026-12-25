import { isIPv4, isIPv6 } from "node:net";

/** The eight groups of an IPv6 address as numbers. */
const ipv6Groups = (ip: string): number[] => {
    // An embedded IPv4 tail (::ffff:203.0.113.7) is two groups.
    const text = ip.replace(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/, (_, a, b, c, d) =>
        `${((Number(a) << 8) | Number(b)).toString(16)}:${((Number(c) << 8) | Number(d)).toString(16)}`
    );
    const [head = "", tail] = text.split("::");
    const parse = (part: string | undefined) => (part ? part.split(":").map((group) => Number.parseInt(group, 16)) : []);
    const left = parse(head);
    const right = parse(tail);
    return [...left, ...Array<number>(8 - left.length - right.length).fill(0), ...right];
};

/**
 * The address to count requests by. One IPv6 customer usually owns a whole /64 network and can
 * use a new address for every request, so the network counts as one client. IPv4 stays as it is.
 */
export const toRateLimitIp = (ip: string): string => {
    const address = ip.split("%")[0] ?? "";
    if (isIPv4(address) || !isIPv6(address)) return ip;

    const groups = ipv6Groups(address);
    const isMappedIPv4 = groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff;
    if (isMappedIPv4) {
        return groups.slice(6).flatMap((group) => [group >> 8, group & 0xff]).join(".");
    }
    return `${groups.slice(0, 4).map((group) => group.toString(16)).join(":")}::/64`;
};

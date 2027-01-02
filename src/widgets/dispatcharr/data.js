// The current /proxy/ts/status contract reports numeric client_count and avg_bitrate_kbps;
// older responses expose clients[] and a formatted bitrate. Never transmit client records.
export const safeNumber = (value) => (Number.isFinite(value) && value >= 0 ? value : null);

const sumComplete = (items) =>
  items.every((value) => safeNumber(value) !== null) ? items.reduce((total, value) => total + value, 0) : null;

export const channelCount = (data) => (Array.isArray(data) ? data.length : safeNumber(data?.count));

export function streamTotals(data) {
  const count = safeNumber(data?.count);
  if (!Array.isArray(data?.channels) || count === null || data.channels.length !== count) {
    return { count, clients: null, bitrate: null };
  }
  const clients = sumComplete(
    data.channels.map(
      (channel) =>
        safeNumber(channel?.client_count) ?? (Array.isArray(channel?.clients) ? channel.clients.length : null),
    ),
  );
  const kbps = sumComplete(data.channels.map((channel) => safeNumber(channel?.avg_bitrate_kbps)));
  return { count, clients, bitrate: kbps === null ? null : kbps * 1000 };
}

export function projectChannels(data) {
  return { count: channelCount(data) };
}

export function projectStreams(data, showNames) {
  const totals = streamTotals(data);
  return {
    ...totals,
    ...(showNames &&
      Array.isArray(data?.channels) && {
        channels: data.channels.map((channel) => ({
          channel_name: typeof channel?.channel_name === "string" ? channel.channel_name : undefined,
          stream_name: typeof channel?.stream_name === "string" ? channel.stream_name : undefined,
          client_count:
            safeNumber(channel?.client_count) ?? (Array.isArray(channel?.clients) ? channel.clients.length : null),
          avg_bitrate:
            typeof channel?.avg_bitrate === "string" &&
            /^\d+(?:\.\d+)? (?:[kK]bps|Mbps|Gbps)$/.test(channel.avg_bitrate)
              ? channel.avg_bitrate
              : null,
        })),
      }),
  };
}

import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { channelCount, safeNumber, streamTotals } from "./data";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";


function StreamEntry({ title, clients, bitrate, clientsLabel }) {
  return (
    <div className="text-theme-700 dark:text-theme-200 relative h-5 rounded-md bg-theme-200/50 dark:bg-theme-900/20 m-1 px-1 flex">
      <div className="text-xs z-10 self-center ml-2 relative h-4 grow mr-2">
        <div className="absolute w-full whitespace-nowrap text-ellipsis overflow-hidden text-left">
          {title} - {clientsLabel}: {clients}
        </div>
      </div>
      <div className="self-center text-xs flex justify-end mr-1.5 pl-1 z-10 text-ellipsis overflow-hidden whitespace-nowrap">
        {bitrate}
      </div>
    </div>
  );
}

const DEFAULT_FIELDS = ["channels", "streams"];

export default function Component({ service: configuredService }) {
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { t } = useTranslation();

  const { widget } = service;

  const { data: channels, error: channelsError } = useWidgetAPI(widget, "channels");
  const { data: streams, error: streamsError } = useWidgetAPI(widget, "streams");

  if (channelsError || streamsError) {
    return <Container service={service} error={channelsError ?? streamsError} />;
  }

  if (!channels || !streams) {
    return (
      <Container service={service}>
        <Block label="dispatcharr.channels" />
        <Block label="dispatcharr.streams" />
      </Container>
    );
  }

  const counts = channelCount(channels);
  const totals =
    Object.hasOwn(streams, "clients") && Object.hasOwn(streams, "bitrate")
      ? { count: safeNumber(streams.count), clients: safeNumber(streams.clients), bitrate: safeNumber(streams.bitrate) }
      : streamTotals(streams);
  const format = (value, units = "common.number") => (value === null ? null : t(units, { value }));

  return (
    <>
      <Container service={service}>
        <Block label="dispatcharr.channels" value={format(counts)} metricRaw={counts} />
        <Block label="dispatcharr.streams" value={format(totals.count)} metricRaw={totals.count} />
        <Block label="dispatcharr.clients" value={format(totals.clients)} metricRaw={totals.clients} />
        <Block
          label="dispatcharr.aggregateBitrate"
          value={format(totals.bitrate, "common.bitrate")}
          metricRaw={totals.bitrate}
        />
      </Container>
      {widget?.enableActiveStreams &&
        streams?.channels &&
        streams.channels.map((activeStream) => (
          <StreamEntry
            title={activeStream.channel_name ?? activeStream.stream_name}
            clients={
              safeNumber(activeStream.client_count) ??
              (Array.isArray(activeStream.clients) ? activeStream.clients.length : "-")
            }
            bitrate={activeStream.avg_bitrate}
            clientsLabel={t("dispatcharr.clients")}
            key={activeStream.channel_name ?? activeStream.stream_name}
          />
        ))}
    </>
  );
}

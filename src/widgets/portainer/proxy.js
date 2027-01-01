import { readers } from "spdpage/extended/readers";
import { createHandler } from "spdpage/gaming/reader";
import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";

const readSummary = async (widget) => (await readers.portainer.read(widget)).numbers;

export default createHandler(readSummary, getServiceWidget, createLogger("portainerSummaryProxy"));

import { readDozzle } from "./client";

import { createHandler } from "spdpage/gaming/reader";
import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";

export default createHandler(readDozzle, getServiceWidget, createLogger("dozzleProxyHandler"));

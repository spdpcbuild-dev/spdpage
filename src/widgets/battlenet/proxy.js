import { readBattlenet } from "./client";

import { createHandler } from "spdpage/gaming/reader";
import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";

export default createHandler(readBattlenet, getServiceWidget, createLogger("battlenetProxyHandler"));

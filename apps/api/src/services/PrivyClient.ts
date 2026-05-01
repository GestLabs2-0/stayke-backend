import { PrivyClient } from "@privy-io/node";

import { PRIVY_KEYS } from "#constants.js";

export const privyService = new PrivyClient({
  appId: PRIVY_KEYS.appId,
  appSecret: PRIVY_KEYS.appSecret,
});
